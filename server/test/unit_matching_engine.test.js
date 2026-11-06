import test from 'node:test';
import assert from 'node:assert/strict';
import { MatchingEngine } from '../src/services/matchingEngine.js';

test('Unit Tests: 5-Dimension Compatibility Matching Engine', async (t) => {

  const testCandidate = {
    id: 'cand_maya',
    name: 'Maya Lin',
    archetype: 'Architect of Serenity',
    traits: {
      anchor: 'creative_autonomy',
      conflict: 'direct_discussion',
      weekend: 'slow_morning'
    }
  };

  await t.test('Computes high harmony score (>=90) when anchors, conflict, and weekend align', () => {
    const userPrefs = {
      anchor: 'creative_autonomy',
      conflict: 'direct_discussion',
      weekend: 'slow_morning',
      swipedArchetypes: {
        'Architect of Serenity': { likes: 3 }
      }
    };

    const result = MatchingEngine.computeCompatibility(userPrefs, testCandidate);

    assert.ok(result.overall >= 90, `Expected overall score >= 90, got ${result.overall}`);
    assert.equal(result.highlightBadge, 'Exceptional Harmony');
    assert.equal(result.scores.coreAnchor, 96);
    assert.equal(result.scores.conflictStyle, 98);
    assert.equal(result.scores.weekendRhythm, 95);
    assert.equal(result.breakdowns.length, 5);
  });

  await t.test('Computes complementary minds score when anchor values complement', () => {
    const userPrefs = {
      anchor: 'curious_analytical',
      conflict: 'space_then_talk',
      weekend: 'active_nature'
    };

    const result = MatchingEngine.computeCompatibility(userPrefs, testCandidate);

    assert.ok(result.overall >= 70 && result.overall < 90);
    assert.equal(result.scores.coreAnchor, 88); // Complementary Minds
    assert.equal(result.scores.conflictStyle, 86); // Healthy Pacing Balance
    assert.equal(result.scores.weekendRhythm, 87); // Balanced Energy
    assert.equal(result.highlightBadge, 'High Chemistry Potential');
  });

  await t.test('Handles empty or undefined preferences gracefully without throwing', () => {
    const result = MatchingEngine.computeCompatibility({}, testCandidate);

    assert.ok(typeof result.overall === 'number');
    assert.ok(result.overall > 0);
    assert.equal(result.breakdowns.length, 5);
  });

});
