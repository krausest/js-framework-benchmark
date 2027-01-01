import { useRef, useState } from '../lib/teact/teact';

export default function useForceUpdate() {
  // eslint-disable-next-line @eslint-react/use-state
  const [_, setTrigger] = useState<boolean>(false);
  const forceUpdateRef = useRef<NoneToVoidFunction>();

  forceUpdateRef.current ??= () => {
    setTrigger((trigger) => !trigger);
  };

  return forceUpdateRef.current;
}
