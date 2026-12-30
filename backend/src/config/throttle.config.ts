import { ThrottlerOptions } from '@nestjs/throttler';

// Every named throttler here applies to every route, so keep a single one
export const THROTTLERS: ThrottlerOptions[] = [{ name: 'default', ttl: 60_000, limit: 120 }];

/** Tighter limit that only the chat controller puts on top of the default */
export const CHAT_THROTTLE = { ttl: 60_000, limit: 10 };
