import type { ProjectWork, AIAlert, VerificationItem, UserAccount, WorkflowStage } from '../types';

export const KPI_METRICS = {
  totalRecommendations: { count: '1,24,532', change: '+12% from last year' },
  totalSanctions: { count: '98,421', change: '+8% from last year' },
  totalPaymentsReleased: { count: '₹3,842 Cr', change: '+11% from last year' },
  completedWorks: { count: '68,230', change: '69% of sanctioned' },
  highRisk: 842,
  mediumRisk: 1126,
  needsReview: 438,
  totalAllocation: '₹5,000 Cr',
  releasedPercentage: '77%',
  delayedWorks: 14892,
};

export const PROJECT_STATUS_DATA = [
  { name: 'In Progress', value: 34, color: '#3B82F6' },
  { name: 'Recommended', value: 22, color: '#8B5CF6' },
  { name: 'Completed', value: 22, color: '#10B981' },
  { name: 'Sanctioned', value: 18, color: '#F59E0B' },
  { name: 'Delayed', value: 4, color: '#EF4444' },
];

export const SECTOR_WISE_DATA = [
  { name: 'Rural Development', percentage: 28, color: '#6366F1' },
  { name: 'Education', percentage: 18, color: '#3B82F6' },
  { name: 'Health', percentage: 16, color: '#10B981' },
  { name: 'Drinking Water', percentage: 14, color: '#06B6D4' },
  { name: 'Sanitation', percentage: 10, color: '#F59E0B' },
  { name: 'Others', percentage: 14, color: '#8B5CF6' },
];

export const FUND_UTILISATION_DATA = [
  { month: 'Apr', allocated: 450, released: 310, utilized: 240 },
  { month: 'May', allocated: 420, released: 380, utilized: 290 },
  { month: 'Jun', allocated: 510, released: 420, utilized: 340 },
  { month: 'Jul', allocated: 480, released: 350, utilized: 270 },
  { month: 'Aug', allocated: 560, released: 490, utilized: 380 },
  { month: 'Sep', allocated: 600, released: 520, utilized: 410 },
  { month: 'Oct', allocated: 430, released: 390, utilized: 320 },
  { month: 'Nov', allocated: 520, released: 470, utilized: 360 },
  { month: 'Dec', allocated: 580, released: 510, utilized: 370 },
];

export const QUARTERLY_UTILISATION_DATA = [
  { quarter: 'Q1 (Apr - Jun)', allocated: 1380, released: 1110, utilized: 870, rate: '78.4%' },
  { quarter: 'Q2 (Jul - Sep)', allocated: 1640, released: 1360, utilized: 1060, rate: '77.9%' },
  { quarter: 'Q3 (Oct - Dec)', allocated: 1530, released: 1370, utilized: 1050, rate: '76.6%' },
  { quarter: 'Q4 (Jan - Mar Proj.)', allocated: 450, released: 0, utilized: 0, rate: 'Pending' },
];

// Timeliness Mock Data
export const TIMELINESS_STAGE_DATA = [
  { stage: 'Rec to Sanction', slaDays: 30, actualDays: 42, delay: '+12d', status: 'Warning' },
  { stage: 'Sanction to Work Order', slaDays: 15, actualDays: 28, delay: '+13d', status: 'Warning' },
  { stage: 'Work Order to Start', slaDays: 20, actualDays: 35, delay: '+15d', status: 'Warning' },
  { stage: 'Execution to Completion', slaDays: 115, actualDays: 143, delay: '+28d', status: 'Critical' },
];

export const DELAY_DISTRIBUTION_DATA = [
  { name: 'On Schedule (<30d)', count: 58420, percentage: 62, color: '#10B981' },
  { name: 'Minor Delay (30-60d)', count: 18210, percentage: 19, color: '#3B82F6' },
  { name: 'Moderate Delay (60-120d)', count: 11400, percentage: 12, color: '#F59E0B' },
  { name: 'Critical Delay (>120d)', count: 6520, percentage: 7, color: '#EF4444' },
];

export const DELAY_BOTTLENECKS = [
  { reason: 'Land Clearance & Inter-dept NOCs', share: 34, color: '#EF4444' },
  { reason: 'Fund Release Lag from SNA to IA', share: 28, color: '#F59E0B' },
  { reason: 'Contractor Tendering Disputes', share: 22, color: '#6366F1' },
  { reason: 'Monsoon & Seasonal Halts', share: 16, color: '#06B6D4' },
];

export const CHRONIC_DELAY_PROJECTS = [
  {
    id: 'DEL-01',
    workId: 'MPLADS-BR-2023-4412',
    name: 'District Hospital ICU Extension',
    district: 'Patna',
    state: 'Bihar',
    mpName: 'Shri Ravi Shankar Prasad',
    sanctionedAmount: '₹1.85 Cr',
    targetDate: '15 Jan 2024',
    daysOverdue: 232,
    primaryReason: 'Contractor abandoned foundation stage',
    riskLevel: 'High'
  },
  {
    id: 'DEL-02',
    workId: 'MPLADS-UP-2023-9921',
    name: 'Rural Drinking Water Overhead Tank',
    district: 'Varanasi',
    state: 'Uttar Pradesh',
    mpName: 'Hon. PM / Varanasi MP',
    sanctionedAmount: '₹95 Lakh',
    targetDate: '30 Mar 2024',
    daysOverdue: 158,
    primaryReason: 'Jal Nigam pipeline NOC pending',
    riskLevel: 'High'
  },
  {
    id: 'DEL-03',
    workId: 'MPLADS-RJ-2023-3120',
    name: 'Secondary School Science Lab Block',
    district: 'Jaipur',
    state: 'Rajasthan',
    mpName: 'Shri Arun Mehta',
    sanctionedAmount: '₹72 Lakh',
    targetDate: '10 May 2024',
    daysOverdue: 117,
    primaryReason: 'Second installment delayed by SNA',
    riskLevel: 'Medium'
  },
  {
    id: 'DEL-04',
    workId: 'MPLADS-MH-2023-8812',
    name: 'Panchayat Community Center & Library',
    district: 'Nashik',
    state: 'Maharashtra',
    mpName: 'Shri Hemant Godse',
    sanctionedAmount: '₹48 Lakh',
    targetDate: '25 Jun 2024',
    daysOverdue: 71,
    primaryReason: 'Material supply chain bottleneck',
    riskLevel: 'Medium'
  },
];

// State / District Comparison Mock Data
export const STATE_COMPARISON_DATA = [
  { state: 'Gujarat', worksRecommended: 8450, sanctionRate: 94.2, utilisationRate: 88.4, releasedCr: 320, spentCr: 283, highRiskCount: 32, avgDays: 165, rank: 1, tier: 'Top Performer' },
  { state: 'Tamil Nadu', worksRecommended: 7920, sanctionRate: 91.0, utilisationRate: 86.1, releasedCr: 305, spentCr: 262, highRiskCount: 45, avgDays: 172, rank: 2, tier: 'Top Performer' },
  { state: 'Maharashtra', worksRecommended: 9840, sanctionRate: 88.5, utilisationRate: 82.5, releasedCr: 390, spentCr: 322, highRiskCount: 98, avgDays: 188, rank: 3, tier: 'Achiever' },
  { state: 'Karnataka', worksRecommended: 6800, sanctionRate: 85.0, utilisationRate: 79.2, releasedCr: 265, spentCr: 210, highRiskCount: 64, avgDays: 195, rank: 4, tier: 'Achiever' },
  { state: 'Odisha', worksRecommended: 5600, sanctionRate: 83.2, utilisationRate: 77.0, releasedCr: 220, spentCr: 169, highRiskCount: 58, avgDays: 198, rank: 5, tier: 'Achiever' },
  { state: 'Rajasthan', worksRecommended: 7120, sanctionRate: 79.4, utilisationRate: 71.8, releasedCr: 280, spentCr: 201, highRiskCount: 142, avgDays: 220, rank: 6, tier: 'Average' },
  { state: 'Madhya Pradesh', worksRecommended: 7450, sanctionRate: 76.1, utilisationRate: 69.5, releasedCr: 295, spentCr: 205, highRiskCount: 156, avgDays: 235, rank: 7, tier: 'Average' },
  { state: 'Uttar Pradesh', worksRecommended: 16850, sanctionRate: 74.0, utilisationRate: 65.2, releasedCr: 680, spentCr: 443, highRiskCount: 214, avgDays: 254, rank: 8, tier: 'Needs Attention' },
  { state: 'West Bengal', worksRecommended: 9400, sanctionRate: 71.3, utilisationRate: 61.4, releasedCr: 375, spentCr: 230, highRiskCount: 178, avgDays: 265, rank: 9, tier: 'Needs Attention' },
  { state: 'Bihar', worksRecommended: 11200, sanctionRate: 68.0, utilisationRate: 58.6, releasedCr: 450, spentCr: 264, highRiskCount: 186, avgDays: 278, rank: 10, tier: 'Needs Attention' },
];

export const DISTRICT_SPOTLIGHT_DATA = {
  leaders: [
    { district: 'Surat', state: 'Gujarat', rate: '96.2%', works: 1240, days: 142 },
    { district: 'Coimbatore', state: 'Tamil Nadu', rate: '94.5%', works: 980, days: 150 },
    { district: 'Pune', state: 'Maharashtra', rate: '92.1%', works: 1450, days: 158 },
  ],
  lagging: [
    { district: 'Patna', state: 'Bihar', rate: '48.2%', works: 1820, days: 310 },
    { district: 'Murshidabad', state: 'West Bengal', rate: '51.4%', works: 1310, days: 295 },
    { district: 'Varanasi', state: 'Uttar Pradesh', rate: '54.8%', works: 1640, days: 282 },
  ]
};

// MP-wise Mock Data
export const MP_WISE_ANALYTICS = [
  {
    id: 'MP-01',
    name: 'Shri Rajesh Patel',
    house: 'Lok Sabha',
    constituency: 'Surat (Gujarat)',
    allocatedCr: 5.0,
    sanctionedCr: 5.0,
    spentCr: 4.82,
    utilisationRate: 96.4,
    recommendedWorks: 55,
    sanctionedWorks: 55,
    completedWorks: 49,
    flaggedIssues: 0,
    status: 'Exemplary',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80'
  },
  {
    id: 'MP-02',
    name: 'Smt. Nirmala Sitharaman',
    house: 'Rajya Sabha',
    constituency: 'Karnataka',
    allocatedCr: 5.0,
    sanctionedCr: 4.90,
    spentCr: 4.55,
    utilisationRate: 91.0,
    recommendedWorks: 28,
    sanctionedWorks: 28,
    completedWorks: 24,
    flaggedIssues: 0,
    status: 'Exemplary',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80'
  },
  {
    id: 'MP-03',
    name: 'Shri Vikram Rao',
    house: 'Lok Sabha',
    constituency: 'Indore (Madhya Pradesh)',
    allocatedCr: 5.0,
    sanctionedCr: 4.85,
    spentCr: 4.42,
    utilisationRate: 88.4,
    recommendedWorks: 42,
    sanctionedWorks: 38,
    completedWorks: 29,
    flaggedIssues: 0,
    status: 'Exemplary',
    avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=150&q=80'
  },
  {
    id: 'MP-04',
    name: 'Dr. K. Annamalai',
    house: 'Lok Sabha',
    constituency: 'Coimbatore (Tamil Nadu)',
    allocatedCr: 5.0,
    sanctionedCr: 4.75,
    spentCr: 4.30,
    utilisationRate: 86.0,
    recommendedWorks: 39,
    sanctionedWorks: 37,
    completedWorks: 31,
    flaggedIssues: 0,
    status: 'Exemplary',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80'
  },
  {
    id: 'MP-05',
    name: 'Shri Arun Mehta',
    house: 'Lok Sabha',
    constituency: 'Jaipur Rural (Rajasthan)',
    allocatedCr: 5.0,
    sanctionedCr: 4.80,
    spentCr: 3.40,
    utilisationRate: 68.0,
    recommendedWorks: 48,
    sanctionedWorks: 42,
    completedWorks: 22,
    flaggedIssues: 3,
    status: 'Flagged',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=150&q=80'
  },
  {
    id: 'MP-06',
    name: 'Smt. Pratibha Joshi',
    house: 'Lok Sabha',
    constituency: 'Bhopal (Madhya Pradesh)',
    allocatedCr: 5.0,
    sanctionedCr: 4.20,
    spentCr: 3.15,
    utilisationRate: 63.0,
    recommendedWorks: 36,
    sanctionedWorks: 28,
    completedWorks: 16,
    flaggedIssues: 2,
    status: 'Flagged',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80'
  },
  {
    id: 'MP-07',
    name: 'Shri Ravi Shankar Prasad',
    house: 'Lok Sabha',
    constituency: 'Patna Sahib (Bihar)',
    allocatedCr: 5.0,
    sanctionedCr: 3.80,
    spentCr: 2.25,
    utilisationRate: 45.0,
    recommendedWorks: 34,
    sanctionedWorks: 24,
    completedWorks: 11,
    flaggedIssues: 1,
    status: 'Delayed',
    avatar: 'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=150&q=80'
  },
  {
    id: 'MP-08',
    name: 'Shri Manmohan Sengupta',
    house: 'Rajya Sabha',
    constituency: 'West Bengal',
    allocatedCr: 5.0,
    sanctionedCr: 2.60,
    spentCr: 1.45,
    utilisationRate: 29.0,
    recommendedWorks: 22,
    sanctionedWorks: 15,
    completedWorks: 6,
    flaggedIssues: 2,
    status: 'Delayed',
    avatar: 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=150&q=80'
  },
];

// Vendor / Implementing Agency Cartel & Monopoly Analysis Mock Data
export const VENDOR_RISK_METRICS = {
  totalRegisteredAgencies: 4820,
  singleBidderContracts: 318,
  monopolyDistrictClusters: 28,
  flaggedCartelNetworks: 14,
  abnormalAdvancePayments: 42,
};

export const VENDOR_ANALYSIS_DATA = [
  {
    id: 'VND-01',
    agencyName: 'XYZ Construction Ltd.',
    districts: ['Bhopal (MP)', 'Jaipur (RJ)'],
    totalWorks: 42,
    totalValueCr: 38.4,
    districtShare: 44.2,
    avgDelayDays: 68,
    riskScore: 78,
    riskLevel: 'High',
    flags: ['Monopoly: >40% contracts in single block', '12 consecutive tenders without rival bidder'],
    status: 'Under Investigation'
  },
  {
    id: 'VND-02',
    agencyName: 'Apex Infrastructure Co.',
    districts: ['Varanasi (UP)', 'Mirzapur (UP)'],
    totalWorks: 26,
    totalValueCr: 22.1,
    districtShare: 28.5,
    avgDelayDays: 42,
    riskScore: 68,
    riskLevel: 'Medium',
    flags: ['94% duplicate geo-image match flagged by vision model', 'Delayed milestone submission'],
    status: 'Notice Issued'
  },
  {
    id: 'VND-03',
    agencyName: 'Jal Shakti Engineering',
    districts: ['Patna (BR)', 'Gaya (BR)'],
    totalWorks: 19,
    totalValueCr: 14.5,
    districtShare: 32.0,
    avgDelayDays: 84,
    riskScore: 62,
    riskLevel: 'Medium',
    flags: ['Abnormal 85% advance drawdown before Stage 1 execution'],
    status: 'Audit In Progress'
  },
  {
    id: 'VND-04',
    agencyName: 'Sahyadri Engineering Works',
    districts: ['Nashik (MH)', 'Pune (MH)'],
    totalWorks: 31,
    totalValueCr: 19.8,
    districtShare: 18.2,
    avgDelayDays: 14,
    riskScore: 38,
    riskLevel: 'Low',
    flags: ['Minor delay in structural sign-off document'],
    status: 'Active'
  },
  {
    id: 'VND-05',
    agencyName: 'Gujarat Vikas Nirman Nigam',
    districts: ['Surat (GJ)', 'Vadodara (GJ)', 'Rajkot (GJ)'],
    totalWorks: 48,
    totalValueCr: 41.2,
    districtShare: 15.1,
    avgDelayDays: -8,
    riskScore: 18,
    riskLevel: 'Low',
    flags: ['Verified clean competitive bidding audit'],
    status: 'Active / Preferred'
  },
  {
    id: 'VND-06',
    agencyName: 'Shivalik Infra Ventures',
    districts: ['Dehradun (UK)', 'Haridwar (UK)'],
    totalWorks: 14,
    totalValueCr: 9.6,
    districtShare: 21.0,
    avgDelayDays: 18,
    riskScore: 24,
    riskLevel: 'Low',
    flags: ['Compliant with eSAKSHI geo-tagging guidelines'],
    status: 'Active'
  },
];

export const RECENT_AI_ALERTS = [
  {
    id: 'ALT-01',
    severity: 'High' as const,
    title: 'Unusual cost for community hall construction',
    location: 'Jaipur, Rajasthan',
    meta: '₹48,00,000 (2.5x regional avg)',
    workId: 'RJ-2024-1187',
  },
  {
    id: 'ALT-02',
    severity: 'High' as const,
    title: 'Same vendor used in 12 projects',
    location: 'Bhopal, Madhya Pradesh',
    meta: 'XYZ Construction Ltd. (Monopoly flag)',
    workId: 'MP-2024-452',
  },
  {
    id: 'ALT-03',
    severity: 'Medium' as const,
    title: 'Uploaded image appears to be duplicate',
    location: 'Varanasi, Uttar Pradesh',
    meta: 'Matches photo from 2022 project',
    workId: 'UP-2024-891',
  },
  {
    id: 'ALT-04',
    severity: 'Medium' as const,
    title: 'Project marked complete without final document',
    location: 'Nashik, Maharashtra',
    meta: 'Missing engineer sign-off',
    workId: 'MH-2024-223',
  },
  {
    id: 'ALT-05',
    severity: 'Low' as const,
    title: 'Irregular payment pattern detected',
    location: 'Patna, Bihar',
    meta: '90% advance released before Stage 1',
    workId: 'BR-2024-556',
  },
];

export const SAMPLE_PROJECTS: ProjectWork[] = [
  {
    id: 'proj-1',
    workId: 'MPLADS-RJ-2024-1187',
    name: 'Community Hall Construction',
    district: 'Jaipur',
    state: 'Rajasthan',
    sector: 'Community Infrastructure',
    estimatedCost: 4800000,
    sanctionedAmount: 4800000,
    recommendedDate: '12 Mar 2024',
    sanctionDate: '02 Apr 2024',
    executingAgency: 'XYZ Construction Ltd.',
    currentStatus: 'In Progress',
    expectedCompletion: '01 Apr 2025 (within 1 year)',
    recommendedBy: 'Shri Arun Mehta (MP)',
    riskScore: 78,
    riskLevel: 'High',
    flaggedReasons: [
      'Cost 2.5x higher than similar projects in neighboring blocks',
      'Vendor has multiple high-cost sanctions within 30 days',
      'Image appears similar to another project in Prayagraj',
      'Incomplete structural stability audit documents uploaded'
    ],
    thumbnail: 'https://images.unsplash.com/photo-1541888946425-d0fbb186c5f8?auto=format&fit=crop&w=800&q=80',
    images: [
      'https://images.unsplash.com/photo-1541888946425-d0fbb186c5f8?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1517581177682-a085bb7ffb15?auto=format&fit=crop&w=800&q=80',
    ],
    lat: 26.9124,
    lng: 75.7876,
  },
  {
    id: 'proj-2',
    workId: 'MPLADS-MP-2024-0452',
    name: 'Road Construction & Drainage',
    district: 'Bhopal',
    state: 'Madhya Pradesh',
    sector: 'Rural Connectivity',
    estimatedCost: 28000000,
    sanctionedAmount: 28000000,
    recommendedDate: '18 Jan 2024',
    sanctionDate: '15 Feb 2024',
    executingAgency: 'XYZ Construction Ltd.',
    currentStatus: 'In Progress',
    expectedCompletion: '30 Dec 2024',
    recommendedBy: 'Smt. Pratibha Joshi (MP)',
    riskScore: 72,
    riskLevel: 'High',
    flaggedReasons: [
      'Same vendor used in 12 consecutive projects without competitive bids',
      'Delayed milestone reporting by over 90 days'
    ],
    thumbnail: 'https://images.unsplash.com/photo-1545459720-aac8509eb02c?auto=format&fit=crop&w=800&q=80',
    images: ['https://images.unsplash.com/photo-1545459720-aac8509eb02c?auto=format&fit=crop&w=800&q=80'],
    lat: 23.2599,
    lng: 77.4126,
  },
  {
    id: 'proj-3',
    workId: 'MPLADS-UP-2024-0891',
    name: 'Anganwadi Center Model Facility',
    district: 'Varanasi',
    state: 'Uttar Pradesh',
    sector: 'Education & Child Welfare',
    estimatedCost: 1800000,
    sanctionedAmount: 1800000,
    recommendedDate: '05 Feb 2024',
    sanctionDate: '28 Feb 2024',
    executingAgency: 'Apex Infrastructure Co.',
    currentStatus: 'In Progress',
    expectedCompletion: '15 Oct 2024',
    recommendedBy: 'Hon. Prime Minister / MP Varanasi',
    riskScore: 68,
    riskLevel: 'Medium',
    flaggedReasons: [
      'Duplicate image detected matching earlier foundation photo from 2022',
      'Geotag coordinate drift detected (> 450m from sanction site)'
    ],
    thumbnail: 'https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=800&q=80',
    images: ['https://images.unsplash.com/photo-1580582932707-520aed937b7b?auto=format&fit=crop&w=800&q=80'],
    lat: 25.3176,
    lng: 82.9739,
  },
  {
    id: 'proj-4',
    workId: 'MPLADS-MH-2024-0223',
    name: 'Govt. High School Renovation',
    district: 'Nashik',
    state: 'Maharashtra',
    sector: 'Education',
    estimatedCost: 3500000,
    sanctionedAmount: 3500000,
    recommendedDate: '10 Nov 2023',
    sanctionDate: '01 Dec 2023',
    executingAgency: 'Sahyadri Engineering Works',
    currentStatus: 'In Progress',
    expectedCompletion: '30 Jun 2024',
    recommendedBy: 'Shri Hemant Godse (MP)',
    riskScore: 64,
    riskLevel: 'Medium',
    flaggedReasons: [
      'Incomplete structural inspection documents uploaded',
      'Marked nearing completion without Stage 2 inspection receipt'
    ],
    thumbnail: 'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=800&q=80',
    images: ['https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=800&q=80'],
    lat: 19.9975,
    lng: 73.7898,
  },
  {
    id: 'proj-5',
    workId: 'MPLADS-BR-2024-0556',
    name: 'Solar Drinking Water Facility',
    district: 'Patna',
    state: 'Bihar',
    sector: 'Drinking Water',
    estimatedCost: 1200000,
    sanctionedAmount: 1200000,
    recommendedDate: '22 Apr 2024',
    sanctionDate: '10 May 2024',
    executingAgency: 'Jal Shakti Engineering',
    currentStatus: 'Recommended',
    expectedCompletion: '15 Dec 2024',
    recommendedBy: 'Shri Ravi Shankar Prasad (MP)',
    riskScore: 61,
    riskLevel: 'Medium',
    flaggedReasons: [
      'Payment pattern anomaly: 90% advance released before foundation',
      'Vendor flagged for past delays in Bhagalpur district'
    ],
    thumbnail: 'https://images.unsplash.com/photo-1544984243-ec57ea16fe25?auto=format&fit=crop&w=800&q=80',
    images: ['https://images.unsplash.com/photo-1544984243-ec57ea16fe25?auto=format&fit=crop&w=800&q=80'],
    lat: 25.5941,
    lng: 85.1376,
  }
];

export const ALL_ALERTS: AIAlert[] = [
  {
    id: 'ALT-101',
    workId: 'RJ-2024-1187',
    projectName: 'Community Hall',
    district: 'Jaipur',
    state: 'Rajasthan',
    riskScore: 78,
    issue: 'Unusually high cost',
    status: 'Open',
    date: '12 Sep 2024',
    severity: 'High',
    amount: 4800000,
    details: 'Project cost per sq ft is ₹3,800 versus district benchmark of ₹1,650. Vendor XYZ Construction Ltd. received multiple high-value awards within 15 days.'
  },
  {
    id: 'ALT-102',
    workId: 'MP-2024-452',
    projectName: 'Road Construction',
    district: 'Bhopal',
    state: 'Madhya Pradesh',
    riskScore: 72,
    issue: 'Same vendor in 12 works',
    status: 'Open',
    date: '10 Sep 2024',
    severity: 'High',
    amount: 28000000,
    details: 'Same agency assigned 12 works in Bhopal and surrounding blocks without competitive tendering process.'
  },
  {
    id: 'ALT-103',
    workId: 'UP-2024-891',
    projectName: 'Anganwadi Center',
    district: 'Varanasi',
    state: 'Uttar Pradesh',
    riskScore: 68,
    issue: 'Duplicate image detected',
    status: 'In Review',
    date: '08 Sep 2024',
    severity: 'Medium',
    amount: 1800000,
    details: 'Computer vision model flagged 94% visual match with an image uploaded in an existing project from Mirzapur.'
  },
  {
    id: 'ALT-104',
    workId: 'MH-2024-223',
    projectName: 'School Renovation',
    district: 'Nashik',
    state: 'Maharashtra',
    riskScore: 64,
    issue: 'Incomplete documents',
    status: 'Open',
    date: '05 Sep 2024',
    severity: 'Medium',
    amount: 3500000,
    details: 'Completion certificate uploaded without district engineer stamp and missing structural audit.'
  },
  {
    id: 'ALT-105',
    workId: 'BR-2024-556',
    projectName: 'Drinking Water Facility',
    district: 'Patna',
    state: 'Bihar',
    riskScore: 61,
    issue: 'Payment pattern anomaly',
    status: 'In Review',
    date: '02 Sep 2024',
    severity: 'Medium',
    amount: 1200000,
    details: 'Rapid consecutive payment requests totaling 85% of sanctioned funds within 3 weeks of work commencement.'
  },
  {
    id: 'ALT-106',
    workId: 'GJ-2024-312',
    projectName: 'Primary Health Center',
    district: 'Surat',
    state: 'Gujarat',
    riskScore: 45,
    issue: 'Minor geo-fencing offset',
    status: 'Resolved',
    date: '28 Aug 2024',
    severity: 'Low',
    amount: 6200000,
    details: 'GPS coordinates had 65m offset due to cellular triangulation error. Rectified after manual surveyor verification.'
  },
  {
    id: 'ALT-107',
    workId: 'KA-2024-118',
    projectName: 'Solar Street Lights',
    district: 'Mysuru',
    state: 'Karnataka',
    riskScore: 28,
    issue: 'Specification mismatch',
    status: 'Resolved',
    date: '20 Aug 2024',
    severity: 'Low',
    amount: 2400000,
    details: 'Pole height variance of 0.5m noted. Resolved after supplier provided compliance certificate.'
  }
];

export const USERS_LIST: UserAccount[] = [
  {
    id: 'USR-01',
    name: 'Rakesh Sharma',
    role: 'CNA',
    organization: 'MoSPI',
    status: 'Active',
    email: 'rakesh.sharma@gov.in',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=150&q=80',
  },
  {
    id: 'USR-02',
    name: 'Anita Verma',
    role: 'State Nodal Authority',
    organization: 'Govt. of Rajasthan',
    status: 'Active',
    email: 'anita.verma@rajasthan.gov.in',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80',
  },
  {
    id: 'USR-03',
    name: 'Suresh Patel',
    role: 'District Authority (DA / DM)',
    organization: 'Jaipur',
    status: 'Active',
    email: 'suresh.patel@jaipur.nic.in',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=150&q=80',
  },
  {
    id: 'USR-04',
    name: 'Manas Singh',
    role: 'User (Implementing Agency)',
    organization: 'XYZ Construction',
    status: 'Active',
    email: 'manas.singh@xyzconstructions.com',
    avatar: 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?auto=format&fit=crop&w=150&q=80',
  },
  {
    id: 'USR-05',
    name: 'Vikram Rao',
    role: 'MP',
    organization: 'Lok Sabha',
    status: 'Active',
    email: 'vikram.rao.mp@sansad.nic.in',
    avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=150&q=80',
  },
  {
    id: 'USR-06',
    name: 'Priya Sharma',
    role: 'Default User (View Only)',
    organization: 'Public Stakeholder / Citizen Vigilance',
    status: 'Active',
    email: 'priya.sharma@mplads-public.in',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=150&q=80',
  }
];

export const WORKFLOW_STAGES: WorkflowStage[] = [
  {
    step: 1,
    title: 'Recommendation',
    actor: 'By MP',
    description: 'MP recommends developmental works, verifies constituency needs & earmarks funds on eSAKSHI.',
    icon: 'FileSpreadsheet',
    aiOversight: 'Validates MP jurisdiction, checks for prohibited/ineligible works against MPLADS guidelines 2023, flags duplicate project proposals.'
  },
  {
    step: 2,
    title: 'Sanction',
    actor: 'By District Authority',
    description: 'District conducts feasibility checks, sanctions the work and assigns Implementing Agency.',
    icon: 'Stamp',
    aiOversight: 'Audits cost estimates against district schedule of rates (SoR), inspects vendor allocation patterns to prevent favoritism.'
  },
  {
    step: 3,
    title: 'Implementation',
    actor: 'By Implementing Agency',
    description: 'IA executes the work, uploads progress documents and images, raises vendor payment requests.',
    icon: 'Hammer',
    aiOversight: 'Computer vision analysis of stage photos (foundation, lintel, roof), EXIF metadata and GPS geofence validation.'
  },
  {
    step: 4,
    title: 'Completion',
    actor: 'Marked by IA',
    description: 'After final inspection, IA marks the work as complete with final documents and asset images.',
    icon: 'CheckCheck',
    aiOversight: 'Mandatory completion certificate verification, plaque image OCR, and automated public transparency record generation.'
  }
];

export const ASSET_VERIFICATION_IMAGES = [
  {
    id: 'img-1',
    date: '12 Apr 2024',
    lat: '26.9124',
    lng: '75.7876',
    stage: 'Foundation',
    url: 'https://images.unsplash.com/photo-1541888946425-d0fbb186c5f8?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'img-2',
    date: '20 May 2024',
    lat: '26.9123',
    lng: '75.7877',
    stage: 'Pillars & Base',
    url: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'img-3',
    date: '15 Jun 2024',
    lat: '26.9125',
    lng: '75.7880',
    stage: 'Superstructure',
    url: 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'img-4',
    date: '01 Aug 2024',
    lat: '26.9124',
    lng: '75.7876',
    stage: 'Finishing & Roof',
    url: 'https://images.unsplash.com/photo-1517581177682-a085bb7ffb15?auto=format&fit=crop&w=600&q=80',
  }
];

export const PROGRESS_VERIFICATION_IMAGES = [
  {
    id: 'prog-img-1',
    date: '20 May 2024',
    lat: '26.9123',
    lng: '75.7877',
    stage: 'Pillars & Base',
    url: 'https://images.unsplash.com/photo-1503387762-592deb58ef4e?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'prog-img-2',
    date: '15 Jun 2024',
    lat: '26.9125',
    lng: '75.7880',
    stage: 'Superstructure',
    url: 'https://images.unsplash.com/photo-1589939705384-5185137a7f0f?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'prog-img-3',
    date: '12 Jul 2024',
    lat: '26.9124',
    lng: '75.7878',
    stage: 'Lintel & Beams',
    url: 'https://images.unsplash.com/photo-1504307651254-35680f356dfd?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'prog-img-4',
    date: '28 Jul 2024',
    lat: '26.9124',
    lng: '75.7876',
    stage: 'Roof Reinforcement',
    url: 'https://images.unsplash.com/photo-1541888946425-d0fbb186c5f8?auto=format&fit=crop&w=600&q=80',
  }
];

export const COMPLETION_VERIFICATION_IMAGES = [
  {
    id: 'comp-img-1',
    date: '05 Aug 2024',
    lat: '26.9124',
    lng: '75.7876',
    stage: 'Finished Exterior',
    url: 'https://images.unsplash.com/photo-1577495508048-b635879837f1?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'comp-img-2',
    date: '08 Aug 2024',
    lat: '26.9124',
    lng: '75.7877',
    stage: 'Community Hall Interior',
    url: 'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'comp-img-3',
    date: '12 Aug 2024',
    lat: '26.9123',
    lng: '75.7876',
    stage: 'Solar Rooftop System',
    url: 'https://images.unsplash.com/photo-1509391365360-2e959784a276?auto=format&fit=crop&w=600&q=80',
  },
  {
    id: 'comp-img-4',
    date: '15 Aug 2024',
    lat: '26.9124',
    lng: '75.7876',
    stage: 'Public Inscription Plaque',
    url: 'https://images.unsplash.com/photo-1517581177682-a085bb7ffb15?auto=format&fit=crop&w=600&q=80',
  }
];
