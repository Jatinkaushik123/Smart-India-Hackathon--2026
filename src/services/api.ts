import type { ProjectWork, AIAlert } from '../types';
import {
  KPI_METRICS,
  SAMPLE_PROJECTS,
  ALL_ALERTS,
} from '../data/mockData';

const API_BASE = import.meta.env.VITE_API_URL ?? '/api';

export interface BackendWork {
  id: number;
  work_name: string;
  category: string | null;
  district: string | null;
  state: string | null;
  mp_name: string | null;
  sanction_amount: number;
  sanctioned_date?: string | null;
  status: string;
  risk_score: number | null;
  risk_tier: string | null;
  data_quality_score: number | null;
  source: string | null;
  flags: string[];
}

export interface BackendWorkDetail extends BackendWork {
  description: string | null;
  sanctioned_date: string | null;
  sanctions: { amount: number; order_no: string | null; sanctioned_date: string | null }[];
  expenditures: {
    amount: number;
    expenditure_date: string | null;
    vendor_name: string | null;
    invoice_no: string | null;
  }[];
  ucs: { amount: number; uc_no: string | null; uc_date: string | null }[];
  data_quality: {
    score: number | null;
    issues: { type: string; field: string; detail: string }[];
  } | null;
  risk: { score: number; tier: string; flags: { code: string; severity: string; reason: string; evidence: string }[] } | null;
  alert: { id: number; status: string; note: string | null } | null;
}

export interface BackendAlert {
  id: number;
  work_id: number;
  work_name: string;
  district: string | null;
  state: string | null;
  score: number;
  tier: string;
  flags: string[];
  reasons: string[];
  status: string;
  note: string | null;
  history: { from: string; to: string; note: string | null; by: string | null; at: string }[];
  data_quality_score: number | null;
  source: string | null;
  created_at: string;
  verified_at: string | null;
}

export interface BackendOverview {
  total_works: number;
  total_sanctioned: number;
  open_alerts: number;
  avg_risk: number;
  avg_quality: number | null;
  by_tier: { high: number; medium: number; low: number };
  by_state: { state: string; count: number; avg_risk: number; high: number; medium: number; low: number }[];
  by_district: { state: string; district: string; count: number; avg_risk: number }[];
  benford: {
    statistic: number;
    p_value: number | null;
    significant: boolean;
    over_represented: number | null;
  };
  top_risky: BackendWork[];
  last_run: string | null;
  status_breakdown?: Record<string, number>;
  completed_works?: number;
  total_expenditure?: number;
}

// Coordinate lookup for major states/districts to position pins accurately on maps
const STATE_COORDINATES: Record<string, { lat: number; lng: number }> = {
  'Bihar': { lat: 25.0961, lng: 85.3131 },
  'Uttar Pradesh': { lat: 26.8467, lng: 80.9462 },
  'Madhya Pradesh': { lat: 22.9734, lng: 78.6569 },
  'Rajasthan': { lat: 27.0238, lng: 74.2179 },
  'Maharashtra': { lat: 19.7515, lng: 75.7139 },
  'Gujarat': { lat: 22.2587, lng: 71.1924 },
  'West Bengal': { lat: 22.9868, lng: 87.855 },
  'Odisha': { lat: 20.9517, lng: 85.0985 },
  'Tamil Nadu': { lat: 11.1271, lng: 78.6569 },
  'Karnataka': { lat: 15.3173, lng: 75.7139 },
  'Delhi': { lat: 28.7041, lng: 77.1025 },
};

// Generic HTTP helper
async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, options);
  if (!res.ok) {
    let errorDetail = `HTTP ${res.status}`;
    try {
      const err = await res.json();
      if (err?.detail) errorDetail = String(err.detail);
    } catch {
      // fallback
    }
    throw new Error(errorDetail);
  }
  return res.json() as Promise<T>;
}

// Convert BackendWork to ProjectWork format
export function mapBackendWorkToProjectWork(bw: BackendWork): ProjectWork {
  const stateCoord = STATE_COORDINATES[bw.state || ''] || {
    lat: 22.0 + ((bw.id * 17) % 80) * 0.08,
    lng: 78.0 + ((bw.id * 23) % 80) * 0.12,
  };

  const statusMap: Record<string, ProjectWork['currentStatus']> = {
    'completed': 'Completed',
    'sanctioned': 'Sanctioned',
    'recommended': 'Recommended',
    'in progress': 'In Progress',
    'delayed': 'Delayed',
  };

  const normalizedStatus = statusMap[bw.status?.toLowerCase()] || 'In Progress';
  const riskTier = (bw.risk_tier ? (bw.risk_tier.charAt(0).toUpperCase() + bw.risk_tier.slice(1)) : 'Low') as 'High' | 'Medium' | 'Low';

  const defaultThumb = 'https://images.unsplash.com/photo-1590486803833-1c5dc8ddd4c8?w=800&auto=format&fit=crop&q=60';

  return {
    id: `bw-${bw.id}`,
    workId: `MPLAD-${(bw.state || 'IN').substring(0, 2).toUpperCase()}-2024-${String(bw.id).padStart(4, '0')}`,
    name: bw.work_name || 'MPLADS Infrastructure Project',
    district: bw.district || 'Unassigned District',
    state: bw.state || 'National',
    sector: bw.category || 'Public Infrastructure',
    // Backend records carry a single sanctioned amount; no separate estimate exists,
    // so show the sanctioned value rather than inventing one.
    estimatedCost: Math.round(bw.sanction_amount || 0),
    sanctionedAmount: bw.sanction_amount || 0,
    recommendedDate: bw.sanctioned_date || 'Not recorded',
    sanctionDate: bw.sanctioned_date || 'Not recorded',
    executingAgency: 'District Rural Development Agency (DRDA)',
    currentStatus: normalizedStatus,
    expectedCompletion: '—',
    recommendedBy: bw.mp_name || 'Member of Parliament',
    riskScore: bw.risk_score || 0,
    riskLevel: riskTier,
    flaggedReasons: bw.flags && bw.flags.length > 0
      ? bw.flags.map(f => f.replace(/_/g, ' ').toUpperCase())
      : ['ROUTINE AUDIT CLEAR'],
    thumbnail: defaultThumb,
    images: [defaultThumb],
    lat: stateCoord.lat + (((bw.id * 31) % 40) - 20) * 0.02,
    lng: stateCoord.lng + (((bw.id * 47) % 40) - 20) * 0.02,
  };
}

// Convert BackendAlert to AIAlert format
export function mapBackendAlertToAIAlert(ba: BackendAlert): AIAlert {
  const statusMap: Record<string, AIAlert['status']> = {
    'open': 'Open',
    'under_review': 'In Review',
    'escalated': 'Open',
    'cleared': 'Resolved',
    'verified_tp': 'Open',
    'verified_fp': 'Resolved',
  };

  const severityMap: Record<string, AIAlert['severity']> = {
    'high': 'High',
    'medium': 'Medium',
    'low': 'Low',
  };

  return {
    id: `alert-${ba.id}`,
    workId: `MPLAD-${(ba.state || 'IN').substring(0, 2).toUpperCase()}-2024-${String(ba.work_id).padStart(4, '0')}`,
    projectName: ba.work_name,
    district: ba.district || 'District',
    state: ba.state || 'State',
    riskScore: Math.round(ba.score),
    issue: ba.reasons && ba.reasons.length > 0 ? ba.reasons[0] : (ba.flags ? ba.flags.join(', ') : 'Anomaly Detected'),
    status: statusMap[ba.status] || 'Open',
    date: ba.created_at ? ba.created_at.split('T')[0] : '2024-09-04',
    severity: severityMap[ba.tier?.toLowerCase()] || 'Medium',
    details: ba.reasons?.join('\n\n') || ba.note || undefined,
    backendWorkId: ba.work_id,
    backendFlags: ba.flags || [],
  };
}

// Aggregates returned by /api/stats/analytics — every chart in the Analytics
// view is derived from these live values.
export interface BackendAnalytics {
  total_works: number;
  total_sanctioned_cr: number;
  dated_sanctions_cr: number;
  total_expenditure_cr: number;
  works_with_spend: number;
  zero_spend_completed_or_executed: number;
  monthly: { month: string; sanctions_cr: number; expenditure_cr: number }[];
  by_state: { state: string; works: number; sanctioned_cr: number; expenditure_cr: number; utilisation: number; high_risk: number }[];
  by_mp: { mp: string; state: string; works: number; sanctioned_cr: number; expenditure_cr: number; utilisation: number; high_risk: number }[];
  by_vendor: { vendor: string; works: number; value_cr: number; districts: number }[];
  flag_counts: Record<string, number>;
  top_zero_spend: {
    id: number;
    work_name: string;
    district: string | null;
    state: string | null;
    mp_name: string | null;
    sanction_amount: number;
    sanctioned_date: string | null;
    status: string;
  }[];
}

// API Methods with automatic fallback to mock data
export const api = {
  // Check if the backend is reachable
  async checkHealth(): Promise<{ live: boolean; service?: string }> {
    try {
      const res = await request<{ status: string; service: string }>('/health');
      return { live: res.status === 'ok', service: res.service };
    } catch {
      return { live: false };
    }
  },

  // Get aggregated overview for KPIs and charts
  async getOverview(): Promise<BackendOverview | null> {
    try {
      return await request<BackendOverview>('/risk-scores');
    } catch (err) {
      console.warn('[API] Failed to fetch overview, using mock data:', err);
      return null;
    }
  },

  // Get money-flow / state / MP / vendor aggregates for the Analytics charts
  async getAnalytics(): Promise<BackendAnalytics | null> {
    try {
      return await request<BackendAnalytics>('/stats/analytics');
    } catch (err) {
      console.warn('[API] Failed to fetch analytics aggregates:', err);
      return null;
    }
  },

  // Fetch paginated works from database
  async getWorks(params?: {
    tier?: string;
    state?: string;
    q?: string;
    limit?: number;
    offset?: number;
  }): Promise<{ total: number; items: ProjectWork[] }> {
    try {
      const qs = new URLSearchParams();
      if (params?.tier) qs.set('tier', params.tier);
      if (params?.state) qs.set('state', params.state);
      if (params?.q) qs.set('q', params.q);
      if (params?.limit) qs.set('limit', String(params.limit));
      if (params?.offset) qs.set('offset', String(params.offset));
      
      const res = await request<{ total: number; items: BackendWork[] }>(`/works?${qs.toString()}`);
      return {
        total: res.total,
        items: res.items.map(mapBackendWorkToProjectWork),
      };
    } catch (err) {
      console.warn('[API] Failed to fetch works from backend, using fallback projects:', err);
      return {
        total: SAMPLE_PROJECTS.length,
        items: SAMPLE_PROJECTS,
      };
    }
  },

  // Fetch a single work by id
  async getWorkDetail(id: number | string): Promise<BackendWorkDetail | null> {
    try {
      const numId = typeof id === 'string' && id.startsWith('bw-') ? id.replace('bw-', '') : id;
      return await request<BackendWorkDetail>(`/works/${numId}`);
    } catch (err) {
      console.warn(`[API] Failed to fetch work detail ${id}:`, err);
      return null;
    }
  },

  // Fetch alerts from backend; filtering happens server-side so results
  // cover the full dataset instead of only the first fetched page.
  async getAlerts(options?: {
    status?: string;
    tier?: string;
    q?: string;
    state?: string;
    limit?: number;
  }): Promise<{ total: number; items: AIAlert[]; rawAlerts: BackendAlert[] }> {
    try {
      const qs = new URLSearchParams({ status: options?.status ?? 'all', limit: String(options?.limit ?? 500) });
      if (options?.tier) qs.set('tier', options.tier);
      if (options?.q?.trim()) {
        let q = options.q.trim();
        // The UI displays composite ids like MPLAD-MA-2024-39003; the backend
        // can only match the numeric work id, so reduce that pattern first.
        const workIdMatch = q.match(/^MPLAD-[A-Za-z]{2}-\d{4}-(\d{1,})$/);
        if (workIdMatch) q = workIdMatch[1];
        qs.set('q', q);
      }
      if (options?.state && options.state !== 'All States') qs.set('state', options.state);
      const res = await request<{ total: number; items: BackendAlert[] }>(`/alerts?${qs.toString()}`);
      return {
        total: res.total,
        items: res.items.map(mapBackendAlertToAIAlert),
        rawAlerts: res.items,
      };
    } catch (err) {
      console.warn('[API] Failed to fetch alerts from backend, using fallback alerts:', err);
      return {
        total: ALL_ALERTS.length,
        items: ALL_ALERTS,
        rawAlerts: [],
      };
    }
  },

  // Exact alert counts for filter tabs (uses backend totals, limit=1 queries)
  async getAlertTabCounts(): Promise<{ all: number; high: number; medium: number; low: number; resolved: number } | null> {
    try {
      const fetchTotal = async (qs: string) => {
        const res = await request<{ total: number }>(`/alerts?${qs}&limit=1`);
        return res.total;
      };
      const [high, medium, low, cleared, verifiedFp] = await Promise.all([
        fetchTotal('tier=high'),
        fetchTotal('tier=medium'),
        fetchTotal('tier=low'),
        fetchTotal('status=cleared'),
        fetchTotal('status=verified_fp'),
      ]);
      const res = await request<{ total: number }>('/alerts?limit=1');
      return { all: res.total, high, medium, low, resolved: cleared + verifiedFp };
    } catch (err) {
      console.warn('[API] Failed to fetch alert tab counts:', err);
      return null;
    }
  },

  // Fetch the exact detection rule catalogue from the engine
  async getRules(): Promise<{ disclaimer: string; rules: { code: string; name?: string; title?: string; severity: string; description?: string; reason?: string }[] } | null> {
    try {
      return await request<{ disclaimer: string; rules: any[] }>('/rules');
    } catch (err) {
      console.warn('[API] Failed to fetch rule catalogue:', err);
      return null;
    }
  },

  // Fetch model/service info (version, tier thresholds, semantics)
  async getInfo(): Promise<any | null> {
    try {
      return await request<any>('/info');
    } catch (err) {
      console.warn('[API] Failed to fetch service info:', err);
      return null;
    }
  },

  // Download the exact fraud-report CSV generated by the backend
  exportCsv(): void {
    window.open(`${API_BASE}/export`, '_blank');
  },

  // Review an alert (investigator workflow)
  async reviewAlert(
    alertId: number | string,
    status: 'under_review' | 'cleared' | 'escalated' | 'open',
    note?: string,
    by?: string
  ): Promise<{ ok: boolean; id: number; status: string } | null> {
    try {
      const rawId = typeof alertId === 'string' && alertId.startsWith('alert-') ? alertId.replace('alert-', '') : alertId;
      return await request<{ ok: boolean; id: number; status: string }>(`/alerts/${rawId}/review`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, note, by }),
      });
    } catch (err) {
      console.error('[API] Error reviewing alert:', err);
      return null;
    }
  },

  // Trigger fraud detection engine recalculation
  async runDetection(): Promise<{ ok: boolean; summary?: any }> {
    try {
      const summary = await request<any>('/detect', { method: 'POST' });
      return { ok: true, summary };
    } catch (err) {
      console.error('[API] Error running detection:', err);
      return { ok: false };
    }
  },

  // Upload an Excel or CSV file
  async uploadFile(file: File): Promise<{ ingested: number; detection: any }> {
    const form = new FormData();
    form.append('file', file);
    return await request<{ ingested: number; detection: any }>('/ingest', {
      method: 'POST',
      body: form,
    });
  },

  // Connect to live alert feed via WebSocket
  connectAlertsWs(
    onMessage: (data: any) => void,
    onStatusChange?: (connected: boolean) => void
  ): () => void {
    const isHttps = window.location.protocol === 'https:';
    const wsProtocol = isHttps ? 'wss:' : 'ws:';
    const wsUrl = `${wsProtocol}//${window.location.host}/api/ws/alerts`;

    let socket: WebSocket | null = null;
    let reconnectTimeout: any = null;
    let isClosedExplicitly = false;

    const connect = () => {
      try {
        socket = new WebSocket(wsUrl);
        
        socket.onopen = () => {
          onStatusChange?.(true);
        };

        socket.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            onMessage(data);
          } catch {
            // ignore non-json
          }
        };

        socket.onclose = () => {
          onStatusChange?.(false);
          if (!isClosedExplicitly) {
            reconnectTimeout = setTimeout(connect, 5000);
          }
        };

        socket.onerror = () => {
          onStatusChange?.(false);
          socket?.close();
        };
      } catch {
        onStatusChange?.(false);
      }
    };

    connect();

    return () => {
      isClosedExplicitly = true;
      clearTimeout(reconnectTimeout);
      if (socket) {
        socket.close();
      }
    };
  },
};
