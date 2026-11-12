import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export interface UserSessionPayload {
  userId: string;
  email: string;
  name: string;
  role: string;
  organizationId?: string;
  organizationSlug?: string;
}

export const CurrentUser = createParamDecorator(
  (data: keyof UserSessionPayload | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request.user as UserSessionPayload | undefined;
    return data && user ? user[data] : user;
  },
);

