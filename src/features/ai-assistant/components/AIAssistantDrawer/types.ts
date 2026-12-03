export interface AIAssistantDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onOpenQuoteWithPrompt: (promptText: string) => void;
}

export interface Message {
  sender: "user" | "ai";
  text: string;
  /** Nom du document joint (messages utilisateur) */
  attachment?: string;
}

export interface Attachment {
  name: string;
  content: string;
}
