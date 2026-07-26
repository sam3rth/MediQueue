import {
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    credentials: true,
  },
})
export class QueueGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(QueueGateway.name);

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('joinRoom')
  handleJoinRoom(
    @MessageBody() data: { doctorId: string },
    @ConnectedSocket() client: Socket,
  ) {
    if (data?.doctorId) {
      const room = `doctor:${data.doctorId}`;
      client.join(room);
      this.logger.log(`Socket ${client.id} joined room ${room}`);
      return { event: 'joinedRoom', room };
    }
  }

  emitQueueUpdated(doctorId: string) {
    this.server.to(`doctor:${doctorId}`).emit('queue:updated');
  }

  emitQueueCalled(doctorId: string, entry: any) {
    this.server.to(`doctor:${doctorId}`).emit('queue:called', entry);
  }

  emitQueueCompleted(doctorId: string, entry: any) {
    this.server.to(`doctor:${doctorId}`).emit('queue:completed', entry);
  }

  emitQueueReset(doctorId: string) {
    this.server.to(`doctor:${doctorId}`).emit('queue:reset');
  }

  emitQueueReordered(doctorId: string) {
    this.server.to(`doctor:${doctorId}`).emit('queue:reordered');
  }

  @SubscribeMessage('ping')
  handlePing(@MessageBody() data: any) {
    return { event: 'pong', data };
  }
}
