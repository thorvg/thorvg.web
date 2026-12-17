import { describe, it, expect } from 'vitest';
import { getTVG } from './helpers';
import { Paint } from '../src/index';


describe('Paint', () => {
  it('is exported from namespace', () => {
    const TVG = getTVG();
    expect(TVG.Paint).toBeDefined();
  });

  it('Shape is instanceof Paint via namespace', () => {
    const TVG = getTVG();
    const shape = new TVG.Shape();
    expect(shape).toBeInstanceOf(TVG.Paint);
  });

  it('Scene is instanceof Paint via namespace', () => {
    const TVG = getTVG();
    const scene = new TVG.Scene();
    expect(scene).toBeInstanceOf(TVG.Paint);
  });

  it('Shape is instanceof Paint via named export', () => {
    const TVG = getTVG();
    const shape = new TVG.Shape();
    expect(shape).toBeInstanceOf(Paint);
  });

  it('id returns 0 by default', () => {
    const TVG = getTVG();
    const shape = new TVG.Shape();
    expect(shape.id).toBe(0);
  });

  it('id setter with number', () => {
    const TVG = getTVG();
    const shape = new TVG.Shape();
    shape.id = 42;
    expect(shape.id).toBe(42);
  });

  it('id setter with string', () => {
    const TVG = getTVG();
    const shape = new TVG.Shape();
    shape.id = 'star';
    const expected = TVG.Accessor.id('star');
    expect(shape.id).toBe(expected);
  });

  it('data stores and clears values', () => {
    const TVG = getTVG();
    const shape = new TVG.Shape();
    const meta = { label: 'button' };

    expect(shape.data).toBeNull();
    shape.data = meta;
    expect(shape.data).toBe(meta);
    shape.data = 0;
    expect(shape.data).toBe(0);
    shape.data = null;
    expect(shape.data).toBeNull();
    shape.data = 'temp';
    shape.data = undefined;
    expect(shape.data).toBeNull();
  });

  it('data persists across wrapper instances', () => {
    const TVG = getTVG();
    const picture = new TVG.Picture();
    picture.load('<svg width="10" height="10"><rect id="target" width="10" height="10"/></svg>', { type: 'svg' });
    const a = picture.paint('target')!;
    const b = picture.paint('target')!;
    const meta = { label: 'button' };

    a.data = meta;
    expect(b.data).toBe(meta);
    b.data = null;
    expect(a.data).toBeNull();
  });

  it('data is released when an added animation is disposed', () => {
    const TVG = getTVG();
    const scene = new TVG.Scene();
    const animation = new TVG.Animation();
    const picture = animation.picture!;
    const ptr = picture.ptr;

    picture.data = { label: 'button' };
    scene.add(picture);
    animation.dispose();
    expect(TVG.Paint.fromPtr(ptr).data).toBeNull();
  });
});
