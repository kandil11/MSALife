import { Module, Controller, Get } from '@nestjs/common';

@Controller()
class GatewayHealthController {
  @Get('health')
  health() {
    return {
      success: true,
      service: 'api-gateway',
      status: 'ok',
      timestamp: new Date().toISOString(),
      routes: {
        auth: '/api/auth',
        clubs: '/api/clubs',
        events: '/api/events',
        rsvps: '/api/rsvps',
        announcements: '/api/announcements',
      },
    };
  }
}

@Module({
  controllers: [GatewayHealthController],
})
export class AppModule {}
