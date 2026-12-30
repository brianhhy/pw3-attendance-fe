import { create } from "zustand";

interface ChatStore {
    isOpen: boolean;
    isClosing: boolean;
    toggleChat: () => void;
}

const CLOSE_ANIMATION_DURATION = 300;

const useChatStore = create<ChatStore>((set, get) => ({
    isOpen: false,
    isClosing: false,

    toggleChat: () => {
        if (!get().isOpen) {
            set({ isOpen: true });
            return;
        }
        set({ isOpen: false, isClosing: true });
        setTimeout(() => set({ isClosing: false }), CLOSE_ANIMATION_DURATION);
    },
}));

export default useChatStore;
