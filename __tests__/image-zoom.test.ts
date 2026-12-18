import {
  clampOffset,
  containSize,
  DOUBLE_TAP_ZOOM,
  doubleTapTransform,
  IDENTITY_TRANSFORM,
  isTap,
  MAX_ZOOM,
  panTransform,
  pinchPoints,
  pinchTransform,
  shouldDismiss,
} from '../src/lib/image-zoom';

const SCREEN = { width: 400, height: 800 };
const CONTENT = { width: 400, height: 300 };

describe('containSize', () => {
  it('should fit a landscape image to the screen width', () => {
    expect(containSize({ width: 1024, height: 768 }, SCREEN)).toEqual({
      width: 400,
      height: 300,
    });
  });

  it('should fit a tall image to the screen height', () => {
    expect(containSize({ width: 100, height: 400 }, SCREEN)).toEqual({
      width: 200,
      height: 800,
    });
  });
});

describe('clampOffset', () => {
  it('should not move an image that fits the screen', () => {
    expect(clampOffset({ x: 50, y: 50 }, 1, CONTENT, SCREEN)).toEqual({
      x: 0,
      y: 0,
    });
  });

  it('should stop the zoomed image at its edges', () => {
    // 2×: 800×600 → até 200 na horizontal; ainda cabe na vertical.
    expect(clampOffset({ x: 500, y: 100 }, 2, CONTENT, SCREEN)).toEqual({
      x: 200,
      y: 0,
    });
  });
});

describe('pinchTransform', () => {
  const gesture = (distance: number) => ({
    startFocal: { x: 0, y: 0 },
    startDistance: 100,
    focal: { x: 0, y: 0 },
    distance,
  });

  it('should zoom with the distance between the fingers', () => {
    expect(
      pinchTransform(IDENTITY_TRANSFORM, gesture(200), CONTENT, SCREEN).scale,
    ).toBe(2);
  });

  it('should not zoom past 4×', () => {
    expect(
      pinchTransform(IDENTITY_TRANSFORM, gesture(1000), CONTENT, SCREEN).scale,
    ).toBe(MAX_ZOOM);
  });

  it('should not zoom out below 1×', () => {
    expect(
      pinchTransform(IDENTITY_TRANSFORM, gesture(20), CONTENT, SCREEN),
    ).toEqual(IDENTITY_TRANSFORM);
  });

  it('should keep the point between the fingers under them', () => {
    const zoomed = pinchTransform(
      IDENTITY_TRANSFORM,
      {
        startFocal: { x: 100, y: 0 },
        startDistance: 100,
        focal: { x: 100, y: 0 },
        distance: 200,
      },
      CONTENT,
      SCREEN,
    );

    expect(zoomed.offset).toEqual({ x: -100, y: 0 });
  });
});

describe('panTransform', () => {
  it('should move a zoomed image within its edges', () => {
    const zoomed = { scale: 2, offset: { x: 0, y: 0 } };

    expect(panTransform(zoomed, { x: 50, y: 0 }, CONTENT, SCREEN)).toEqual({
      scale: 2,
      offset: { x: 50, y: 0 },
    });
    expect(
      panTransform(zoomed, { x: 999, y: 0 }, CONTENT, SCREEN).offset.x,
    ).toBe(200);
  });
});

describe('doubleTapTransform', () => {
  it('should zoom to 2.5× at 1×', () => {
    expect(
      doubleTapTransform(IDENTITY_TRANSFORM, { x: 0, y: 0 }, CONTENT, SCREEN),
    ).toEqual({ scale: DOUBLE_TAP_ZOOM, offset: { x: 0, y: 0 } });
  });

  it('should zoom on the tapped point', () => {
    const zoomed = doubleTapTransform(
      IDENTITY_TRANSFORM,
      { x: 100, y: 0 },
      CONTENT,
      SCREEN,
    );

    expect(zoomed.offset.x).toBe(-150);
  });

  it('should go back to 1× when zoomed', () => {
    expect(
      doubleTapTransform(
        { scale: 3, offset: { x: 10, y: 10 } },
        { x: 0, y: 0 },
        CONTENT,
        SCREEN,
      ),
    ).toEqual(IDENTITY_TRANSFORM);
  });
});

describe('shouldDismiss', () => {
  it('should close after a long or fast drag down', () => {
    expect(shouldDismiss(150, 0)).toBe(true);
    expect(shouldDismiss(30, 1.5)).toBe(true);
  });

  it('should stay open after a short, slow drag', () => {
    expect(shouldDismiss(60, 0.2)).toBe(false);
  });
});

describe('isTap', () => {
  it('should accept a short touch that barely moves', () => {
    expect(isTap({ x: 2, y: 3 }, 100)).toBe(true);
  });

  it('should reject a drag or a long press', () => {
    expect(isTap({ x: 30, y: 0 }, 100)).toBe(false);
    expect(isTap({ x: 0, y: 0 }, 600)).toBe(false);
  });
});

describe('pinchPoints', () => {
  it('should give the midpoint and the distance of two fingers', () => {
    expect(pinchPoints({ x: 0, y: 0 }, { x: 30, y: 40 })).toEqual({
      focal: { x: 15, y: 20 },
      distance: 50,
    });
  });
});
