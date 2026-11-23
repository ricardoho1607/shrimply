import type { ReactNode } from 'react';
import { Modal, type ModalProps } from 'react-native';

type Props = Omit<ModalProps, 'children'> & {
  children: () => ReactNode;
};

function ModalContent({ render }: { render: Props['children'] }) {
  return render();
}

export default function FarmModal({ children, ...props }: Props) {
  // Let the native modal decide when to mount its body, including during dismissal.
  return <Modal {...props}><ModalContent render={children} /></Modal>;
}
