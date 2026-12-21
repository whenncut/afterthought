import type { Metadata } from "next";
import { BoardsView } from "@/components/boards/boards-view";

export const metadata: Metadata = {
  title: "My Boards",
};

export default function BoardIndexPage() {
  return <BoardsView />;
}
