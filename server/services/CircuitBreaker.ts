/**
 * Circuit Breaker Pattern Implementation
 * Protège contre les défaillances en cascade des services externes
 */
export interface CircuitBreakerOptions {
  failureThreshold: number;    // Nombre d'échecs avant ouverture
  recoveryTimeout: number;     // Temps avant tentative de récupération (ms)
  monitorInterval: number;     // Intervalle de monitoring (ms)
  expectedErrors?: string[];   // Erreurs attendues (ne comptent pas comme échecs)
}

export enum CircuitState {
  CLOSED = 'CLOSED',      // Normal - les requêtes passent
  OPEN = 'OPEN',          // Bloqué - les requêtes échouent immédiatement
  HALF_OPEN = 'HALF_OPEN' // Test - une seule requête autorisée
}

export interface CircuitMetrics {
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  lastFailureTime?: Date;
  lastSuccessTime?: Date;
  currentState: CircuitState;
  stateChangeHistory: Array<{ state: CircuitState; timestamp: Date; reason: string }>;
}

export class CircuitBreaker {
  private state: CircuitState = CircuitState.CLOSED;
  private failureCount: number = 0;
  private lastFailureTime?: Date;
  private lastSuccessTime?: Date;
  private nextAttemptTime?: Date;
  private metrics: CircuitMetrics;
  private options: CircuitBreakerOptions;

  constructor(
    private name: string,
    options: Partial<CircuitBreakerOptions> = {}
  ) {
    this.options = {
      failureThreshold: 5,
      recoveryTimeout: 60000, // 1 minute
      monitorInterval: 10000, // 10 secondes
      expectedErrors: [],
      ...options
    };

    this.metrics = {
      totalRequests: 0,
      successfulRequests: 0,
      failedRequests: 0,
      currentState: this.state,
      stateChangeHistory: []
    };

    this.startMonitoring();
  }

  /**
   * Exécuter une fonction avec protection Circuit Breaker
   */
  async execute<T>(fn: () => Promise<T>): Promise<T> {
    this.metrics.totalRequests++;

    // Vérifier l'état du circuit
    if (this.state === CircuitState.OPEN) {
      if (this.canAttemptReset()) {
        this.transitionToHalfOpen();
      } else {
        throw new Error(`Circuit breaker '${this.name}' is OPEN`);
      }
    }

    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure(error);
      throw error;
    }
  }

  /**
   * Gestion du succès
   */
  private onSuccess(): void {
    this.failureCount = 0;
    this.lastSuccessTime = new Date();
    this.metrics.successfulRequests++;

    if (this.state === CircuitState.HALF_OPEN) {
      this.transitionToClosed('Recovery successful');
    }
  }

  /**
   * Gestion de l'échec
   */
  private onFailure(error: any): void {
    this.lastFailureTime = new Date();
    this.metrics.lastFailureTime = this.lastFailureTime;
    this.metrics.failedRequests++;

    // Vérifier si l'erreur est attendue
    const errorMessage = error?.message || error?.toString() || '';
    const isExpectedError = this.options.expectedErrors?.some(expected => 
      errorMessage.includes(expected)
    );

    if (!isExpectedError) {
      this.failureCount++;
      
      if (this.state === CircuitState.HALF_OPEN || 
          (this.state === CircuitState.CLOSED && this.failureCount >= this.options.failureThreshold)) {
        this.transitionToOpen(`Failure threshold reached (${this.failureCount}/${this.options.failureThreshold})`);
      }
    }
  }

  /**
   * Transition vers l'état CLOSED
   */
  private transitionToClosed(reason: string): void {
    this.state = CircuitState.CLOSED;
    this.metrics.currentState = this.state;
    this.metrics.stateChangeHistory.push({
      state: this.state,
      timestamp: new Date(),
      reason
    });
    
    console.log(`🟢 [CircuitBreaker:${this.name}] CLOSED - ${reason}`);
  }

  /**
   * Transition vers l'état OPEN
   */
  private transitionToOpen(reason: string): void {
    this.state = CircuitState.OPEN;
    this.metrics.currentState = this.state;
    this.metrics.stateChangeHistory.push({
      state: this.state,
      timestamp: new Date(),
      reason
    });
    
    this.nextAttemptTime = new Date(Date.now() + this.options.recoveryTimeout);
    console.log(`🔴 [CircuitBreaker:${this.name}] OPEN - ${reason}. Next attempt: ${this.nextAttemptTime}`);
  }

  /**
   * Transition vers l'état HALF_OPEN
   */
  private transitionToHalfOpen(): void {
    this.state = CircuitState.HALF_OPEN;
    this.metrics.currentState = this.state;
    this.metrics.stateChangeHistory.push({
      state: this.state,
      timestamp: new Date(),
      reason: 'Attempting recovery'
    });
    
    console.log(`🟡 [CircuitBreaker:${this.name}] HALF_OPEN - Testing recovery`);
  }

  /**
   * Vérifier si on peut tenter une récupération
   */
  private canAttemptReset(): boolean {
    return this.nextAttemptTime ? new Date() >= this.nextAttemptTime : false;
  }

  /**
   * Monitoring automatique
   */
  private startMonitoring(): void {
    setInterval(() => {
      this.monitor();
    }, this.options.monitorInterval);
  }

  /**
   * Monitoring de l'état du circuit
   */
  private monitor(): void {
    const now = new Date();
    
    // Log des métriques périodiques
    if (this.metrics.totalRequests > 0) {
      const successRate = (this.metrics.successfulRequests / this.metrics.totalRequests) * 100;
      console.log(`📊 [CircuitBreaker:${this.name}] State: ${this.state}, Success Rate: ${successRate.toFixed(1)}%, Total: ${this.metrics.totalRequests}`);
    }
  }

  /**
   * Obtenir les métriques du circuit
   */
  getMetrics(): CircuitMetrics {
    return { ...this.metrics };
  }

  /**
   * Forcer la réinitialisation du circuit (pour les tests)
   */
  forceReset(): void {
    this.failureCount = 0;
    this.nextAttemptTime = undefined;
    this.transitionToClosed('Manual reset');
  }

  /**
   * Obtenir l'état actuel
   */
  getState(): CircuitState {
    return this.state;
  }

  /**
   * Vérifier si le circuit est ouvert
   */
  isOpen(): boolean {
    return this.state === CircuitState.OPEN;
  }
}

// Instances globales pour les services externes
export const circuitBreakers = {
  sitaAPI: new CircuitBreaker('SITA_API', {
    failureThreshold: 3,
    recoveryTimeout: 30000, // 30 secondes
    expectedErrors: ['authentication_failed', 'rate_limit_exceeded']
  }),
  
  twilioAPI: new CircuitBreaker('TWILIO_API', {
    failureThreshold: 5,
    recoveryTimeout: 60000, // 1 minute
    expectedErrors: ['invalid_phone_number', 'message_too_long']
  }),
  
  huggingFaceAPI: new CircuitBreaker('HUGGING_FACE_API', {
    failureThreshold: 3,
    recoveryTimeout: 45000, // 45 secondes
    expectedErrors: ['model_not_found', 'input_too_long']
  })
};
