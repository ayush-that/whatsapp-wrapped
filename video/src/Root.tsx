import React from 'react';
import {Composition} from 'remotion';
import {Wrapped, TOTAL, FPS} from './Wrapped';

export const Root: React.FC = () => (
  <Composition id="Wrapped" component={Wrapped} durationInFrames={TOTAL} fps={FPS} width={1080} height={1350} />
);
