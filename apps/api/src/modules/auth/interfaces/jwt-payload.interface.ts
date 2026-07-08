export interface JwtPayload {
  sub: string;
  email: string;
  userType: string;
  iat?: number;
  exp?: number;
}
