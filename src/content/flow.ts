// The chats that fly through the 3D pieces at the top of a page: [what a customer writes, what happens next]. All invented.
export type FlowKind = 'services' | 'services-dental' | 'win-back' | 'win-back-dental' | 'audit';
type Hub = 'mark' | 'tooth' | 'phone' | 'glass';

export const FLOWS: Record<FlowKind, { hub: Hub; chats: [string, string][] }> = {
  services: { hub: 'mark', chats: [['How much is it?', 'Answered'], ['Are you open today?', 'Answered'], ['I’ll think about it', 'Followed up'], ['Do you deliver?', 'Answered'], ['Maybe next week', 'Followed up'], ['Can I pay today?', 'Sold']] },
  'services-dental': { hub: 'tooth', chats: [['How much are braces?', 'Answered'], ['Do implants hurt?', 'Answered'], ['I’ll think about it', 'Followed up'], ['Are aligners quicker?', 'Answered'], ['Maybe next week', 'Followed up'], ['Is Friday free?', 'Booked']] },
  'win-back': { hub: 'phone', chats: [['Asked the price', 'Still want it?'], ['Went quiet', 'Yes, please!'], ['“Maybe next week”', 'Is it still free?'], ['Seen, no reply', 'How do I pay?'], ['Asked the price', 'Yes, send it'], ['Went quiet', 'I’m back!']] },
  'win-back-dental': { hub: 'phone', chats: [['Asked about braces', 'Is Friday free?'], ['Went quiet', 'Yes, please!'], ['“Maybe next week”', 'I’m ready now'], ['Seen, no reply', 'Can I come in?'], ['Asked about implants', 'Book me in'], ['Went quiet', 'I’m back!']] },
  audit: { hub: 'glass', chats: [['How much is it?', 'Answered late'], ['Do you deliver?', 'No reply'], ['I’ll think about it', 'No follow-up'], ['Are you open today?', 'No reply'], ['Maybe next week', 'Forgotten'], ['Can I pay today?', 'Answered late']] },
};
