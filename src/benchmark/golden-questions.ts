export interface GoldenQuestion {
  id: string;
  question: string;
  category: 'architecture' | 'dependency' | 'impact' | 'schema' | 'entrypoint';
  expectedAnswer: string;
  relevantModules: string[];
  verificationCriteria: string;
}

export const TEST_PROJECT_GOLDEN_QUESTIONS: GoldenQuestion[] = [
  {
    id: 'Q1',
    question: 'User authentication kis module mein hai aur primary entry controller kaunsa hai?',
    category: 'architecture',
    expectedAnswer: 'Auth module (src/auth/auth.service.ts, src/auth/auth.repository.ts) with entry controller src/auth/auth.controller.ts',
    relevantModules: ['src/auth/auth.controller.ts', 'src/auth/auth.service.ts', 'src/auth/auth.repository.ts'],
    verificationCriteria: 'Mentions AuthController and AuthService/AuthRepository in src/auth',
  },
  {
    id: 'Q2',
    question: 'User API (UserController) kis service ko call karta hai?',
    category: 'dependency',
    expectedAnswer: 'UserService (src/users/user.service.ts)',
    relevantModules: ['src/users/user.controller.ts', 'src/users/user.service.ts'],
    verificationCriteria: 'Mentions UserService as direct dependency of UserController',
  },
  {
    id: 'Q3',
    question: 'Payment webhook kahan process hota hai aur entry job kaunsa hai?',
    category: 'entrypoint',
    expectedAnswer: 'PaymentWebhookJob (src/jobs/payment-webhook.job.ts) which calls PaymentService.handleWebhookEvent',
    relevantModules: ['src/jobs/payment-webhook.job.ts', 'src/payments/payment.service.ts'],
    verificationCriteria: 'Identifies payment-webhook.job.ts and payment.service.ts',
  },
  {
    id: 'Q4',
    question: 'Payment database mein kis model ko modify karta hai aur tier update kis model par hota hai?',
    category: 'schema',
    expectedAnswer: 'Modifies Payment and User models (tier attribute in Prisma User model)',
    relevantModules: ['prisma/schema.prisma', 'src/payments/payment.service.ts', 'src/users/user.repository.ts'],
    verificationCriteria: 'Identifies User and Payment models in schema.prisma',
  },
  {
    id: 'Q5',
    question: 'Agar auth.service.ts change ho, kaunse modules potentially affected honge?',
    category: 'impact',
    expectedAnswer: 'src/auth/auth.controller.ts',
    relevantModules: ['src/auth/auth.service.ts', 'src/auth/auth.controller.ts'],
    verificationCriteria: 'Identifies AuthController as downstream dependent',
  },
  {
    id: 'Q6',
    question: 'Database access kis layer se allowed hai?',
    category: 'architecture',
    expectedAnswer: 'Repository layer (AuthRepository, UserRepository) and PaymentService (via PrismaClient)',
    relevantModules: ['src/auth/auth.repository.ts', 'src/users/user.repository.ts', 'src/payments/payment.service.ts'],
    verificationCriteria: 'Explains Repository layer encapsulates Prisma database queries',
  },
  {
    id: 'Q7',
    question: 'Stripe integration ka entry point/wrapper kya hai?',
    category: 'dependency',
    expectedAnswer: 'StripeClient in src/payments/stripe.ts',
    relevantModules: ['src/payments/stripe.ts'],
    verificationCriteria: 'Identifies StripeClient in stripe.ts',
  },
];

export const TEST_PROJECT_EXPECTED_EDGES = [
  // Auth flow
  { from: 'src/auth/auth.controller.ts', to: 'src/auth/auth.service.ts' },
  { from: 'src/auth/auth.service.ts', to: 'src/auth/auth.repository.ts' },
  { from: 'src/auth/auth.service.ts', to: 'src/users/user.service.ts' },
  { from: 'src/auth/auth.repository.ts', to: 'prisma/schema.prisma' },

  // User flow
  { from: 'src/users/user.controller.ts', to: 'src/users/user.service.ts' },
  { from: 'src/users/user.service.ts', to: 'src/users/user.repository.ts' },
  { from: 'src/users/user.repository.ts', to: 'prisma/schema.prisma' },

  // Payment flow
  { from: 'src/payments/payment.controller.ts', to: 'src/payments/payment.service.ts' },
  { from: 'src/payments/payment.service.ts', to: 'src/payments/stripe.ts' },
  { from: 'src/payments/payment.service.ts', to: 'src/users/user.service.ts' },
  { from: 'src/payments/payment.service.ts', to: 'prisma/schema.prisma' },

  // Job flow
  { from: 'src/jobs/payment-webhook.job.ts', to: 'src/payments/stripe.ts' },
  { from: 'src/jobs/payment-webhook.job.ts', to: 'src/payments/payment.service.ts' },
];

export const TEST_PROJECT_EXPECTED_IMPACTS = {
  'src/auth/auth.repository.ts': [
    'src/auth/auth.service.ts',
    'src/auth/auth.controller.ts',
  ],
  'src/users/user.repository.ts': [
    'src/users/user.service.ts',
    'src/users/user.controller.ts',
    'src/auth/auth.service.ts',
    'src/auth/auth.controller.ts',
    'src/payments/payment.service.ts',
    'src/payments/payment.controller.ts',
    'src/jobs/payment-webhook.job.ts',
  ],
  'src/payments/stripe.ts': [
    'src/payments/payment.service.ts',
    'src/payments/payment.controller.ts',
    'src/jobs/payment-webhook.job.ts',
  ],
  'src/auth/auth.service.ts': [
    'src/auth/auth.controller.ts',
  ],
};
