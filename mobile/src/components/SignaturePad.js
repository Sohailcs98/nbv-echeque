// Finger signature pad. Draws with react-native-svg; no extra native code needed.
import React, { useMemo, useRef, useState } from 'react';
import { View, Text, PanResponder, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { C } from '../theme';
import { GhostButton } from './ui';

export default function SignaturePad({ onChange, onDrawingChange, disabled, height = 160 }) {
  const [paths, setPaths] = useState([]);
  const [current, setCurrent] = useState('');
  const currentRef = useRef('');
  const cb = useRef({});
  cb.current = { onChange, onDrawingChange };

  const responder = useMemo(() => {
    const point = (e) => {
      const { locationX, locationY } = e.nativeEvent;
      return `${locationX.toFixed(1)},${locationY.toFixed(1)}`;
    };
    const finish = () => {
      let p = currentRef.current;
      if (p) {
        if (!p.includes('L')) p += ' l0.5,0.5'; // a tap leaves a dot
        setPaths((prev) => [...prev, p]);
        cb.current.onChange && cb.current.onChange(true);
      }
      currentRef.current = '';
      setCurrent('');
      cb.current.onDrawingChange && cb.current.onDrawingChange(false);
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => !disabled,
      onMoveShouldSetPanResponder: () => !disabled,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        currentRef.current = 'M' + point(e);
        setCurrent(currentRef.current);
        cb.current.onDrawingChange && cb.current.onDrawingChange(true);
      },
      onPanResponderMove: (e) => {
        currentRef.current += ' L' + point(e);
        setCurrent(currentRef.current);
      },
      onPanResponderRelease: finish,
      onPanResponderTerminate: finish,
    });
  }, [disabled]);

  const clear = () => {
    setPaths([]);
    setCurrent('');
    currentRef.current = '';
    onChange && onChange(false);
  };

  const empty = paths.length === 0 && !current;

  return (
    <View>
      <View style={[st.pad, { height }, disabled && { opacity: 0.45 }]} {...responder.panHandlers}>
        <View style={st.baseline} pointerEvents="none" />
        {empty ? (
          <Text style={st.hint} pointerEvents="none">
            {disabled ? 'Complete the steps above first' : 'Sign here with your finger'}
          </Text>
        ) : null}
        <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
          {paths.map((d, i) => (
            <Path key={i} d={d} stroke="#1E3A8A" strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" />
          ))}
          {current ? <Path d={current} stroke="#1E3A8A" strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round" /> : null}
        </Svg>
      </View>
      <GhostButton title="Clear" icon="refresh" onPress={clear} disabled={empty} style={{ alignSelf: 'flex-end', marginTop: 8 }} />
    </View>
  );
}

const st = StyleSheet.create({
  pad: {
    borderRadius: 16,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#BFD0EE',
    backgroundColor: '#F7F9FE',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  baseline: { position: 'absolute', left: 20, right: 20, bottom: 34, height: 1, backgroundColor: '#C9D6F0' },
  hint: { textAlign: 'center', color: C.faint, fontSize: 14, fontWeight: '600' },
});
