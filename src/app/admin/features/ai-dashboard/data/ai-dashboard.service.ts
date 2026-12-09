import { Injectable } from '@angular/core';

import { createMockFeatures, mockModels, mockSwitchParam } from './ai-dashboard.mock';
import { AiFeature, AiOverview } from './ai-dashboard.models';

// The AI Dashboard's only data access. Provided on the feature route.
//
// MOCK: an in-memory store with simulated latency. Moving to HTTP changes only this file. It is NOT
// an API contract; see 10-ai-dashboard.md. When a generation form needs the defaults (Themes slice
// 2, Tasks), this moves to a service both can reach, and not before.
@Injectable()
export class AiDashboardService {
  private features: AiFeature[] = createMockFeatures();

  async overview(): Promise<AiOverview> {
    await latency();
    const mock = mockSwitch();
    if (mock === 'fail') {
      throw new Error('Mock overview failure');
    }
    return { models: mock === 'empty' ? [] : mockModels, features: this.features };
  }

  /** Sets the model a feature uses by default, and returns the updated feature. */
  async setDefaultModel(featureKey: string, modelId: string): Promise<AiFeature> {
    await latency();
    if (mockSwitch() === 'save-fail') {
      throw new Error('Mock save failure');
    }
    if (!mockModels.some((model) => model.id === modelId)) {
      throw new Error(`Unknown model ${modelId}`);
    }
    let updated: AiFeature | undefined;
    this.features = this.features.map((feature) => {
      if (feature.key !== featureKey) {
        return feature;
      }
      updated = { ...feature, defaultModelId: modelId };
      return updated;
    });
    if (!updated) {
      throw new Error(`Unknown feature ${featureKey}`);
    }
    return updated;
  }
}

// Review-only switches, read here so no page code knows about them.
function mockSwitch(): string | null {
  return new URLSearchParams(window.location.search).get(mockSwitchParam);
}

function latency(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 300 + Math.random() * 300));
}
