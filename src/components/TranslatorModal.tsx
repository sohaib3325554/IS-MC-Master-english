interface TranslatorModalProps {
  isOpen: boolean;
  initialQuery?: string;
  onClose: () => void;
}

export function TranslatorModal({ isOpen, initialQuery, onClose }: TranslatorModalProps) {
  // Placeholder component for future implementation
  if (!isOpen) return null;
  
  return null;
}
