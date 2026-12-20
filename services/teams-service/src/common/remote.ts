import { BadRequestException, ServiceUnavailableException } from '@nestjs/common';

export async function getRemote<T>(path: string): Promise<T> {
  const base = (process.env.API_GATEWAY_URL || 'http://localhost:3000').replace(/\/$/, '');
  try {
    const response = await fetch(base + '/api/' + path, { signal: AbortSignal.timeout(3000) });
    if (response.status === 404) throw new BadRequestException('Referenced record not found');
    if (!response.ok) throw new Error('Upstream error');
    const result = await response.json();
    if (result.success !== true || result.data == null) throw new Error('Invalid response');
    return result.data as T;
  } catch (error) {
    if (error instanceof BadRequestException) throw error;
    throw new ServiceUnavailableException('Required campus service unavailable');
  }
}
