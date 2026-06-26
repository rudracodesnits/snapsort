/**
 * SnapSort AI — Dependency Injection Container
 * Simple service locator pattern with lazy initialization and type safety
 */

export const DI_TOKENS = {
  // Repositories
  ScannerRepository: Symbol('ScannerRepository'),
  OCRRepository: Symbol('OCRRepository'),
  CategorizationRepository: Symbol('CategorizationRepository'),
  SearchRepository: Symbol('SearchRepository'),
  DuplicateRepository: Symbol('DuplicateRepository'),
  CleanupRepository: Symbol('CleanupRepository'),
  CollectionRepository: Symbol('CollectionRepository'),

  // Services
  OCRProcessor: Symbol('OCRProcessor'),
  TextExtractor: Symbol('TextExtractor'),
  CategorizationEngine: Symbol('CategorizationEngine'),
  SearchEngine: Symbol('SearchEngine'),
  PerceptualHasher: Symbol('PerceptualHasher'),
  SimilarityScorer: Symbol('SimilarityScorer'),
  StorageAnalyzer: Symbol('StorageAnalyzer'),
  CleanupRecommender: Symbol('CleanupRecommender'),

  // Data Access Objects
  ScreenshotDAO: Symbol('ScreenshotDAO'),
  OCRResultDAO: Symbol('OCRResultDAO'),
  CategoryDAO: Symbol('CategoryDAO'),
  CollectionDAO: Symbol('CollectionDAO'),
  DuplicateDAO: Symbol('DuplicateDAO'),
  SearchDAO: Symbol('SearchDAO'),
} as const;

type Factory<T> = () => T;

interface Registration<T> {
  factory: Factory<T>;
  instance: T | null;
  singleton: boolean;
}

/**
 * Lightweight DI container with singleton support
 */
class Container {
  private registrations = new Map<symbol, Registration<unknown>>();

  /**
   * Register a singleton service
   */
  registerSingleton<T>(token: symbol, factory: Factory<T>): void {
    this.registrations.set(token, {
      factory,
      instance: null,
      singleton: true,
    });
  }

  /**
   * Register a transient service (new instance each time)
   */
  registerTransient<T>(token: symbol, factory: Factory<T>): void {
    this.registrations.set(token, {
      factory,
      instance: null,
      singleton: false,
    });
  }

  /**
   * Resolve a registered service
   */
  resolve<T>(token: symbol): T {
    const registration = this.registrations.get(token);
    if (!registration) {
      throw new Error(`[DI Container] No registration found for token: ${token.toString()}`);
    }

    if (registration.singleton) {
      if (!registration.instance) {
        registration.instance = registration.factory();
      }
      return registration.instance as T;
    }

    return registration.factory() as T;
  }

  /**
   * Check if a token is registered
   */
  has(token: symbol): boolean {
    return this.registrations.has(token);
  }

  /**
   * Reset the container (useful for testing)
   */
  reset(): void {
    this.registrations.clear();
  }

  /**
   * Reset singleton instances without removing registrations
   */
  resetInstances(): void {
    for (const registration of this.registrations.values()) {
      registration.instance = null;
    }
  }
}

/** Global DI container instance */
export const container = new Container();
