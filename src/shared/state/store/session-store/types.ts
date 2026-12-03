import type {
  UserDTO,
  QuoteRequestDTO,
  BookingDTO,
  CartItemDTO,
  OrderDTO,
  TicketDTO,
  UserRole,
} from "@/services/api/contract/types";

/** Session admin mise de côté pendant une consultation (jamais écrasée). */
export interface AdminAside {
  token: string | null;
  currentUser: UserDTO;
  accountRole: UserRole;
  quotes: QuoteRequestDTO[];
  bookings: BookingDTO[];
  orders: OrderDTO[];
  tickets: TicketDTO[];
  enrolledCourseIds: string[];
  cart: CartItemDTO[];
}
