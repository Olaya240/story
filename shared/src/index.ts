export type Role = "ADMINISTRATOR" | "HR_MANAGER" | "DEPARTMENT_MANAGER" | "EMPLOYEE";
export const recognitionCategories = ["Excellence", "Integrity", "Hospitality", "Innovation"] as const;
export type RecognitionCategory = (typeof recognitionCategories)[number];

export type Department =
  | "Rooms"
  | "Food & Beverage"
  | "Spa"
  | "Guest Relations"
  | "Finance"
  | "People & Culture"
  | "Marketing"
  | "Engineering";

export type Employee = {
  id: string;
  name: string;
  email: string;
  role: Role;
  department: Department;
  title: string;
  location: string;
  avatar: string;
  phone?: string;
  biography?: string;
  status?: string;
  satisfaction: number;
  trainingCompletion: number;
  recognitionScore: number;
  skills: string[];
  careerGoal: string;
  managerId?: string;
  startDate: string;
  risk: "Low" | "Medium" | "High";
};

export type NewsItem = {
  id: string;
  title: string;
  category: "Announcement" | "Culture" | "Operations" | "Guest Experience";
  excerpt: string;
  body: string;
  image: string;
  author: string;
  pinned: boolean;
  likes: number;
  comments: number;
  publishedAt: string;
};

export type Recognition = {
  id: string;
  from: string;
  to: string;
  badge: "Golden Key" | "Service Star" | "Mentor" | "Innovation" | "Team Lift";
  category: "Guest Delight" | "Leadership" | "Learning" | "Teamwork" | "Innovation";
  message: string;
  reactions: number;
  comments: number;
  createdAt: string;
};

export type Course = {
  id: string;
  title: string;
  category: "Service Excellence" | "Leadership" | "Compliance" | "Wellbeing" | "Digital";
  duration: string;
  level: "Foundation" | "Intermediate" | "Advanced";
  progress: number;
  image: string;
  resources: number;
  quizQuestions: number;
  recommendedFor: Department[];
};

export type Survey = {
  id: string;
  title: string;
  type: "Pulse" | "Satisfaction" | "Anonymous" | "Builder";
  participation: number;
  score: number;
  closesAt: string;
  responses: number;
};

export type Activity = {
  id: string;
  actor: string;
  action: string;
  module: "Employees" | "News" | "Recognition" | "Training" | "Surveys" | "Settings";
  createdAt: string;
};

export type DashboardMetric = {
  label: string;
  value: string;
  delta: string;
  tone: "gold" | "green" | "blue" | "rose";
};

export type AuthUser = Pick<Employee, "id" | "name" | "email" | "role" | "department" | "title" | "avatar">;

export const employees: Employee[] = [
  {
    id: "emp-hr-01",
    name: "Sophia Laurent",
    email: "sophia.laurent@hotels-story.com",
    role: "HR_MANAGER",
    department: "People & Culture",
    title: "Director of People & Culture",
    location: "Hotel Story Le Carrousel",
    avatar: "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=256&q=80",
    satisfaction: 92,
    trainingCompletion: 95,
    recognitionScore: 90,
    skills: ["Talent Management", "Strategic HR", "Workforce Engagement"],
    careerGoal: "Elevate global employee experience across all properties",
    startDate: "2020-01-15",
    risk: "Low"
  },
  {
    id: "emp-admin-01",
    name: "Arthur Pendelton",
    email: "arthur.pendelton@hotels-story.com",
    role: "ADMINISTRATOR",
    department: "Engineering",
    title: "System Super Admin",
    location: "Operations HQ",
    avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=256&q=80",
    satisfaction: 95,
    trainingCompletion: 98,
    recognitionScore: 92,
    skills: ["System Control", "Security Auditing", "Platform Governance"],
    careerGoal: "Maintain zero downtime and enterprise-grade security",
    startDate: "2019-05-10",
    risk: "Low"
  },
  {
    id: "emp-001",
    name: "Redoine El Fakir",
    email: "redoine.elfakir@hotels-story.com",
    role: "DEPARTMENT_MANAGER",
    department: "Rooms",
    title: "Manager Room Service",
    location: "Hotel Story Le Carrousel",
    avatar: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=256&q=80",
    satisfaction: 88,
    trainingCompletion: 86,
    recognitionScore: 84,
    skills: ["Room service", "Guest recovery", "Team coordination"],
    careerGoal: "Standardize luxury in-room dining rituals",
    startDate: "2022-03-14",
    risk: "Low"
  },
  {
    id: "emp-002",
    name: "Alae Chebir",
    email: "alae.chebir@hotels-story.com",
    role: "EMPLOYEE",
    department: "Finance",
    title: "Accounts Payable Accountant",
    location: "Hotel Story Le Carrousel",
    avatar: "https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=256&q=80",
    satisfaction: 86,
    trainingCompletion: 74,
    recognitionScore: 76,
    skills: ["Supplier accounting", "Invoice control", "Financial accuracy"],
    careerGoal: "Improve supplier payment reporting and controls",
    startDate: "2021-10-04",
    managerId: "emp-001",
    risk: "Low"
  },
  {
    id: "emp-003",
    name: "Rehab Waaziz",
    email: "rehab.waaziz@hotels-story.com",
    role: "EMPLOYEE",
    department: "Guest Relations",
    title: "Front Desk Agent",
    location: "Hotel Story Le Carrousel",
    avatar: "https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=256&q=80",
    satisfaction: 82,
    trainingCompletion: 79,
    recognitionScore: 83,
    skills: ["Front desk", "Guest welcome", "Reservation support"],
    careerGoal: "Become guest relations supervisor",
    startDate: "2023-01-09",
    managerId: "emp-001",
    risk: "Low"
  },
  {
    id: "emp-004",
    name: "Sahat Mouhammed",
    email: "sahat.mouhammed@hotels-story.com",
    role: "EMPLOYEE",
    department: "Food & Beverage",
    title: "Chef de Partie",
    location: "Hotel Story Le Carrousel",
    avatar: "https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=256&q=80",
    satisfaction: 79,
    trainingCompletion: 72,
    recognitionScore: 78,
    skills: ["Kitchen operations", "Food preparation", "Service timing"],
    careerGoal: "Progress toward sous-chef responsibilities",
    startDate: "2022-06-20",
    managerId: "emp-001",
    risk: "Medium"
  },
  {
    id: "emp-005",
    name: "Saad Melouni",
    email: "saad.melouni@hotels-story.com",
    role: "EMPLOYEE",
    department: "Marketing",
    title: "Marketing Coordinator",
    location: "Hotel Story Le Carrousel",
    avatar: "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=256&q=80",
    satisfaction: 84,
    trainingCompletion: 81,
    recognitionScore: 80,
    skills: ["Campaign coordination", "Brand content", "Guest communication"],
    careerGoal: "Build stronger employer brand campaigns",
    startDate: "2023-04-17",
    managerId: "emp-001",
    risk: "Low"
  },
  {
    id: "emp-006",
    name: "Youssef El Ardi",
    email: "youssef.elardi@hotels-story.com",
    role: "EMPLOYEE",
    department: "Food & Beverage",
    title: "Chef de Rang",
    location: "Hotel Story Le Carrousel",
    avatar: "https://images.unsplash.com/photo-1527980965255-d3b416303d12?auto=format&fit=crop&w=256&q=80",
    satisfaction: 81,
    trainingCompletion: 77,
    recognitionScore: 82,
    skills: ["Table service", "Guest care", "Upselling"],
    careerGoal: "Develop into restaurant supervisor",
    startDate: "2021-12-01",
    managerId: "emp-001",
    risk: "Low"
  },
  {
    id: "emp-007",
    name: "Bassma Elmekkaoui",
    email: "bassma.elmekkaoui@hotels-story.com",
    role: "EMPLOYEE",
    department: "Rooms",
    title: "Housekeeping Coordinator",
    location: "Hotel Story Le Carrousel",
    avatar: "https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=256&q=80",
    satisfaction: 87,
    trainingCompletion: 83,
    recognitionScore: 85,
    skills: ["Housekeeping coordination", "Room readiness", "Quality follow-up"],
    careerGoal: "Improve housekeeping planning and room-status workflows",
    startDate: "2020-09-15",
    managerId: "emp-008",
    risk: "Low"
  },
  {
    id: "emp-008",
    name: "Omar El Haddad",
    email: "omar.elhaddad@hotels-story.com",
    role: "DEPARTMENT_MANAGER",
    department: "Rooms",
    title: "Housekeeping Supervisor",
    location: "Hotel Story Le Carrousel",
    avatar: "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=256&q=80",
    satisfaction: 83,
    trainingCompletion: 75,
    recognitionScore: 79,
    skills: ["Housekeeping supervision", "Team briefings", "Quality audits"],
    careerGoal: "Lead a complete rooms quality program",
    startDate: "2019-11-22",
    managerId: "emp-001",
    risk: "Medium"
  },
  {
    id: "emp-009",
    name: "Nassira Laoukili",
    email: "nassira.laoukili@hotels-story.com",
    role: "EMPLOYEE",
    department: "Food & Beverage",
    title: "Chef de Partie",
    location: "Hotel Story Le Carrousel",
    avatar: "https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=256&q=80",
    satisfaction: 80,
    trainingCompletion: 70,
    recognitionScore: 77,
    skills: ["Kitchen preparation", "Menu consistency", "Food safety"],
    careerGoal: "Strengthen advanced culinary production skills",
    startDate: "2022-08-08",
    managerId: "emp-001",
    risk: "Medium"
  }
];

export const news: NewsItem[] = [
  {
    id: "news-001",
    title: "New signature arrival ritual launches Monday",
    category: "Guest Experience",
    excerpt: "A refined welcome choreography will help every team create a warmer first five minutes.",
    body: "The experience team has finalized the new arrival ritual after trials with Guest Relations, Rooms, and Food & Beverage.",
    image: "https://images.unsplash.com/photo-1551882547-ff40c63fe5fa?auto=format&fit=crop&w=1200&q=80",
    author: "Rehab Waaziz",
    pinned: true,
    likes: 128,
    comments: 24,
    publishedAt: "2026-06-24"
  },
  {
    id: "news-002",
    title: "Quarterly learning week opens for enrollment",
    category: "Culture",
    excerpt: "Employees can now reserve seats in leadership labs, service refreshers, and wellbeing sessions.",
    body: "Learning week includes 32 sessions across all properties, with hybrid options for night teams.",
    image: "https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=1200&q=80",
    author: "Saad Melouni",
    pinned: false,
    likes: 86,
    comments: 13,
    publishedAt: "2026-06-20"
  },
  {
    id: "news-003",
    title: "Harbor Retreat earns five-star spa distinction",
    category: "Announcement",
    excerpt: "The spa team has been recognized for consistency, calm service, and highly personalized care.",
    body: "This distinction reflects guest feedback, mystery audits, and peer coaching across the wellness team.",
    image: "https://images.unsplash.com/photo-1540555700478-4be289fbecef?auto=format&fit=crop&w=1200&q=80",
    author: "Redoine El Fakir",
    pinned: true,
    likes: 203,
    comments: 37,
    publishedAt: "2026-06-18"
  }
];

export const recognitions: Recognition[] = [
  {
    id: "rec-001",
    from: "Rehab Waaziz",
    to: "Youssef El Ardi",
    badge: "Service Star",
    category: "Guest Delight",
    message: "Transformed a delayed anniversary dinner into a memory the guests called unforgettable.",
    reactions: 42,
    comments: 9,
    createdAt: "2026-06-26"
  },
  {
    id: "rec-002",
    from: "Redoine El Fakir",
    to: "Bassma Elmekkaoui",
    badge: "Mentor",
    category: "Leadership",
    message: "Built a calm onboarding rhythm for the new wellness team without slowing daily operations.",
    reactions: 55,
    comments: 12,
    createdAt: "2026-06-25"
  },
  {
    id: "rec-003",
    from: "Saad Melouni",
    to: "Omar El Haddad",
    badge: "Innovation",
    category: "Innovation",
    message: "Reduced energy variance reporting from four days to one afternoon with a cleaner workflow.",
    reactions: 31,
    comments: 4,
    createdAt: "2026-06-23"
  }
];

export const courses: Course[] = [
  {
    id: "course-001",
    title: "Luxury Service Recovery",
    category: "Service Excellence",
    duration: "2h 10m",
    level: "Advanced",
    progress: 72,
    image: "https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=1000&q=80",
    resources: 6,
    quizQuestions: 12,
    recommendedFor: ["Guest Relations", "Rooms", "Food & Beverage"]
  },
  {
    id: "course-002",
    title: "Manager Coaching Studio",
    category: "Leadership",
    duration: "3h 30m",
    level: "Intermediate",
    progress: 44,
    image: "https://images.unsplash.com/photo-1552664730-d307ca884978?auto=format&fit=crop&w=1000&q=80",
    resources: 9,
    quizQuestions: 18,
    recommendedFor: ["People & Culture", "Guest Relations", "Engineering"]
  },
  {
    id: "course-003",
    title: "Wellbeing and Burnout Signals",
    category: "Wellbeing",
    duration: "1h 25m",
    level: "Foundation",
    progress: 91,
    image: "https://images.unsplash.com/photo-1506126613408-eca07ce68773?auto=format&fit=crop&w=1000&q=80",
    resources: 5,
    quizQuestions: 8,
    recommendedFor: ["Spa", "People & Culture", "Rooms"]
  }
];

export const surveys: Survey[] = [
  { id: "survey-001", title: "June Employee Pulse", type: "Pulse", participation: 84, score: 88, closesAt: "2026-06-30", responses: 428 },
  { id: "survey-002", title: "Learning Week Feedback", type: "Anonymous", participation: 62, score: 91, closesAt: "2026-07-05", responses: 219 },
  { id: "survey-003", title: "Manager Support Index", type: "Satisfaction", participation: 73, score: 82, closesAt: "2026-07-12", responses: 311 }
];

export const activities: Activity[] = [
  { id: "act-001", actor: "Saad Melouni", action: "approved three course enrollments", module: "Training", createdAt: "09:45" },
  { id: "act-002", actor: "Rehab Waaziz", action: "published a recognition for Youssef", module: "Recognition", createdAt: "10:20" },
  { id: "act-003", actor: "Redoine El Fakir", action: "updated department permissions", module: "Settings", createdAt: "11:05" },
  { id: "act-004", actor: "Bassma Elmekkaoui", action: "completed Wellbeing and Burnout Signals", module: "Training", createdAt: "12:10" }
];

export const metrics: DashboardMetric[] = [
  { label: "Employee satisfaction", value: "83%", delta: "+2.8%", tone: "gold" },
  { label: "Training completion", value: "77%", delta: "+5.4%", tone: "green" },
  { label: "Recognition score", value: "80", delta: "+8", tone: "blue" },
  { label: "Real employees", value: "9", delta: "from Classeur2.ods", tone: "rose" }
];

export const analyticsSeries = [
  { month: "Jan", satisfaction: 76, training: 61, recognition: 69 },
  { month: "Feb", satisfaction: 78, training: 65, recognition: 71 },
  { month: "Mar", satisfaction: 80, training: 68, recognition: 74 },
  { month: "Apr", satisfaction: 81, training: 71, recognition: 76 },
  { month: "May", satisfaction: 82, training: 74, recognition: 78 },
  { month: "Jun", satisfaction: 83, training: 77, recognition: 80 }
];

export const departmentPerformance = [
  { department: "Rooms", score: 86, employees: 3 },
  { department: "F&B", score: 80, employees: 3 },
  { department: "Finance", score: 86, employees: 1 },
  { department: "Guest", score: 82, employees: 1 },
  { department: "Marketing", score: 84, employees: 1 }
];

export const roleLabels: Record<Role, string> = {
  ADMINISTRATOR: "Administrator",
  HR_MANAGER: "HR Manager",
  DEPARTMENT_MANAGER: "Department Manager",
  EMPLOYEE: "Employee"
};

export const demoPassword = "StoryConnect2026!";



