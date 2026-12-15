// A QR code drawn with react-native-svg, used for the phone typing panel.
import React, {useMemo} from 'react';
import Svg, {Path, Rect} from 'react-native-svg';
import qrcode from 'qrcode-generator';

export default function GammaQRCode({value, size}: {value: string; size: number}) {
  const {path, count} = useMemo(() => {
    const qr = qrcode(0, 'M');
    qr.addData(value);
    qr.make();
    const n = qr.getModuleCount();
    let d = '';
    for (let row = 0; row < n; row++) {
      for (let col = 0; col < n; col++) {
        if (qr.isDark(row, col)) d += `M${col} ${row}h1v1h-1z`;
      }
    }
    return {path: d, count: n};
  }, [value]);

  return (
    <Svg width={size} height={size} viewBox={`-2 -2 ${count + 4} ${count + 4}`} accessibilityLabel="QR code">
      <Rect x={-2} y={-2} width={count + 4} height={count + 4} fill="#ffffff" />
      <Path d={path} fill="#0A1022" />
    </Svg>
  );
}
