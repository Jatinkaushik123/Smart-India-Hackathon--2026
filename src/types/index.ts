export type ScreenView = 
  | 'landing' 
  | 'login' 
  | 'dashboard' 
  | 'workflow' 
  | 'project-detail' 
  | 'verification' 
  | 'alerts' 
  | 'analytics' 
  | 'admin';

export type PortalPov = 'admin' | 'user' | 'viewer';

export type UserRole = 'cna' | 'sna' | 'da' | 'ia' | 'mp' | 'viewer';

export interface ProjectWork {
  id: string;
  workId: string;
  name: string;
  district: string;
  state: string;
  sector: string;
  estimatedCost: number;
  sanctionedAmount: number;
  recommendedDate: string;
  sanctionDate: string;
  executingAgency: string;
  currentStatus: 'Recommended' | 'Sanctioned' | 'In Progress' | 'Completed' | 'Delayed';
  expectedCompletion: string;
  recommendedBy: string;
  riskScore: number;
  riskLevel: 'High' | 'Medium' | 'Low';
  flaggedReasons: string[];
  thumbnail: string;
  images: string[];
  lat: number;
  lng: number;
}

export interface AIAlert {
  id: string;
  workId: string;
  projectName: string;
  district: string;
  state: string;
  riskScore: number;
  issue: string;
  status: 'Open' | 'In Review' | 'Resolved';
  date: string;
  severity: 'High' | 'Medium' | 'Low';
  amount?: number;
  details?: string;
  /** Numeric work id in the backend DB, when the alert came from the live API */
  backendWorkId?: number;
  /** Raw engine flag codes attached to this alert */
  backendFlags?: string[];
}

export interface VerificationItem {
  id: string;
  workId: string;
  projectName: string;
  stage: string;
  date: string;
  image: string;
  lat: number;
  lng: number;
  locationName: string;
  checks: {
    validFormat: boolean;
    gpsMatch: boolean;
    noDuplicate: boolean;
    timestampValid: boolean;
  };
}

export interface UserAccount {
  id: string;
  name: string;
  role: string;
  organization: string;
  status: 'Active' | 'Inactive' | 'Verified';
  email: string;
  phone?: string;
  avatar?: string;
}

export interface WorkflowStage {
  step: number;
  title: string;
  actor: string;
  description: string;
  icon: string;
  aiOversight: string;
}
