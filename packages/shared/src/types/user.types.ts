export type UserType = 'proveedor' | 'comprador' | 'admin';

export interface User {
  id: string;
  email: string;
  name: string;
  userType: UserType;
  verifiedEmail: boolean;
  createdAt: string;
}

export interface Proveedor {
  id: string;
  userId: string;
  empresaNombre: string;
  rutEmpresa: string | null;
  sector: string | null;
  region: string | null;
  giroCiomercial: string | null;
  licitacionesGanadas: number;
  tasaExito: number;
  montoAdjudicado: number;
  plan: 'free' | 'pro' | 'business';
  planExpiresAt: string | null;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  user: User;
}

export interface RegisterRequest {
  email: string;
  password: string;
  name: string;
  userType: UserType;
}
