// @ts-nocheck
import {
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
  OnGatewayConnection,
  OnGatewayDisconnect,
  MessageBody,
  ConnectedSocket
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { POSService } from './pos.service';
import { UseGuards } from '@nestjs/common';

@WebSocketGateway({
  namespace: 'pos',
  cors: {
    origin: '*',
    credentials: true
  }
})
export class POSGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private activeSessions = new Map<string, Set<string>>();
  private productLocks = new Map<string, { productId: string; windowId: string; sessionId: string }>();

  constructor(private posService: POSService) {}

  handleConnection(client: Socket) {
    const sessionId = client.handshake.query.sessionId as string;

    if (!sessionId) {
      client.disconnect();
      return;
    }

    if (!this.activeSessions.has(sessionId)) {
      this.activeSessions.set(sessionId, new Set());
    }

    this.activeSessions.get(sessionId)!.add(client.id);
    client.join(`session-${sessionId}`);

    console.log(`POS Window connected: ${client.id} to session ${sessionId}`);

    // Send current active windows count
    this.server.to(`session-${sessionId}`).emit('window-count', {
      count: this.activeSessions.get(sessionId)!.size
    });
  }

  handleDisconnect(client: Socket) {
    const sessionId = client.handshake.query.sessionId as string;

    if (sessionId && this.activeSessions.has(sessionId)) {
      this.activeSessions.get(sessionId)!.delete(client.id);

      // Clean up product locks from this client
      for (const [lockKey, lock] of this.productLocks.entries()) {
        if (lock.windowId === client.id) {
          this.productLocks.delete(lockKey);
          this.server.to(`session-${sessionId}`).emit('product-unlocked', {
            productId: lock.productId
          });
        }
      }

      // Update window count
      this.server.to(`session-${sessionId}`).emit('window-count', {
        count: this.activeSessions.get(sessionId)!.size
      });
    }

    console.log(`POS Window disconnected: ${client.id}`);
  }

  /**
   * Broadcast cart update to all windows in session
   */
  @SubscribeMessage('cart-update')
  handleCartUpdate(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { sessionId: string; windowId: string; items: any[] }
  ) {
    // Broadcast to all windows in this session EXCEPT sender
    client.to(`session-${data.sessionId}`).emit('cart-updated', {
      windowId: data.windowId,
      items: data.items
    });
  }

  /**
   * Check stock availability
   */
  @SubscribeMessage('stock-check')
  async handleStockCheck(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { sessionId: string; productId: string }
  ) {
    const { sessionId, productId } = data;

    // Check available stock
    const stockInfo = await this.posService.checkStock(productId);

    // Broadcast to all windows in session
    this.server.to(`session-${sessionId}`).emit('stock-updated', {
      productId,
      available: stockInfo.available,
      inStock: stockInfo.inStock
    });

    return stockInfo;
  }

  /**
   * Lock product for editing in specific window
   */
  @SubscribeMessage('lock-product')
  handleLockProduct(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { sessionId: string; productId: string; windowId: string }
  ) {
    const { sessionId, productId, windowId } = data;
    const lockKey = `${sessionId}-${productId}`;

    // Check if already locked
    if (this.productLocks.has(lockKey)) {
      const existingLock = this.productLocks.get(lockKey)!;
      
      // If locked by different window, deny
      if (existingLock.windowId !== windowId) {
        client.emit('lock-denied', {
          productId,
          lockedBy: existingLock.windowId
        });
        return { success: false, message: 'Product locked by another window' };
      }
    }

    // Create lock
    this.productLocks.set(lockKey, { productId, windowId, sessionId });

    // Broadcast lock to other windows
    client.to(`session-${sessionId}`).emit('product-locked', {
      productId,
      lockedBy: windowId
    });

    return { success: true, message: 'Product locked' };
  }

  /**
   * Release product lock
   */
  @SubscribeMessage('unlock-product')
  handleUnlockProduct(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { sessionId: string; productId: string }
  ) {
    const { sessionId, productId } = data;
    const lockKey = `${sessionId}-${productId}`;

    this.productLocks.delete(lockKey);

    // Broadcast unlock
    this.server.to(`session-${sessionId}`).emit('product-unlocked', {
      productId
    });

    return { success: true, message: 'Product unlocked' };
  }

  /**
   * Notify transaction completed
   */
  @SubscribeMessage('transaction-completed')
  handleTransactionCompleted(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { sessionId: string; windowId: string; transactionId: string }
  ) {
    const { sessionId, windowId, transactionId } = data;

    // Broadcast to all windows
    this.server.to(`session-${sessionId}`).emit('transaction-completed', {
      windowId,
      transactionId
    });
  }

  /**
   * Sync inventory change across all windows
   */
  @SubscribeMessage('inventory-sync')
  handleInventorySync(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: { sessionId: string; changes: Array<{ productId: string; quantity: number }> }
  ) {
    const { sessionId, changes } = data;

    // Broadcast to all windows
    this.server.to(`session-${sessionId}`).emit('inventory-changed', {
      changes
    });
  }

  /**
   * Alert low stock
   */
  async alertLowStock(sessionId: string, productId: string, currentQty: number) {
    this.server.to(`session-${sessionId}`).emit('low-stock-alert', {
      productId,
      currentQty,
      message: `Low stock alert: Only ${currentQty} units remaining`
    });
  }
}
