import { Injectable } from '@angular/core';

import { DashboardSnapshot, createSnapshot, emptySnapshot, mockSwitchParam } from './dashboard.mock';
import {
  AiDefault,
  DashboardHighlights,
  DashboardOverview,
  LevelSummary,
  ReviewQueue,
  StudentFeedbackSummary,
  ThemeStatusCounts
} from './dashboard.models';

// The Dashboard's only data access, with one method per widget so each loads and fails on its own.
// Provided on the feature route.
//
// MOCK: reads the other modules' seeds with simulated latency. Moving to HTTP changes only this
// file. It is NOT an API contract; see 13-dashboard.md (D8).
@Injectable()
export class DashboardService {
  private readonly snapshot: DashboardSnapshot = createSnapshot();

  async highlights(): Promise<DashboardHighlights> {
    await latency();
    return this.data('fail-highlights').highlights;
  }

  async overview(): Promise<DashboardOverview> {
    await latency();
    return this.data('fail-overview').overview;
  }

  /** The themes awaiting review, the longest-waiting first (D2). */
  async reviewQueue(limit: number): Promise<ReviewQueue> {
    await latency();
    const items = this.data('fail-review').awaitingReview;
    return { items: items.slice(0, limit), total: items.length };
  }

  /** Levels that have groups, in level order. */
  async groupsByLevel(): Promise<LevelSummary[]> {
    await latency();
    return this.data('fail-levels').levels;
  }

  /** Each AI feature's default model, as the AI Dashboard sets it. */
  async aiDefaults(): Promise<AiDefault[]> {
    await latency();
    return this.data('fail-ai').aiDefaults;
  }

  async themeStatus(): Promise<ThemeStatusCounts> {
    await latency();
    return this.data('fail-themes').themeStatus;
  }

  /** Student ratings by week and the newest comments, without students (D4). */
  async studentFeedback(commentLimit: number): Promise<StudentFeedbackSummary> {
    await latency();
    const feedback = this.data('fail-feedback').feedback;
    return { ...feedback, latestComments: feedback.latestComments.slice(0, commentLimit) };
  }

  private data(failSwitch: string): DashboardSnapshot {
    const mock = new URLSearchParams(window.location.search).get(mockSwitchParam);
    if (mock === 'fail' || mock === failSwitch) {
      throw new Error(`Mock dashboard failure (${failSwitch})`);
    }
    return mock === 'empty' ? emptySnapshot : this.snapshot;
  }
}

function latency(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 300 + Math.random() * 300));
}
