import { describe, expect, it } from 'vitest';
import { isAndroid, routeFromDeepLink } from './native';

describe('deep links', () => {
  it('maps lifetracker:// links to routes', () => {
    expect(routeFromDeepLink('lifetracker://capture')).toBe('/capture');
    expect(routeFromDeepLink('lifetracker://today')).toBe('/');
    expect(routeFromDeepLink('lifetracker://')).toBe('/');
    expect(routeFromDeepLink('lifetracker://tasks?task=abc&steps=1')).toBe('/tasks?task=abc&steps=1');
    expect(routeFromDeepLink('lifetracker://nowhere')).toBe('/');
    expect(routeFromDeepLink('lifetracker://quick-note')).toBe('/quick-note');
    expect(routeFromDeepLink('lifetracker://partner')).toBe('/partner');
    expect(routeFromDeepLink('lifetracker://time')).toBe('/time');
    expect(routeFromDeepLink('https://example.com')).toBeNull();
  });
  it('is not Android in tests', () => {
    expect(isAndroid()).toBe(false);
  });
});
