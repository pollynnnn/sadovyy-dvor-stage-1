import type { DefaultSession } from 'next-auth';
import type { AppRole } from '../auth';

declare module 'next-auth' {
  interface Session {
    user: {
      id: string;
      role: AppRole;
      sessionVersion: number;
    } & DefaultSession['user'];
  }

  interface User {
    role: AppRole;
    sessionVersion: number;
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    role?: AppRole;
    sessionVersion?: number;
  }
}
