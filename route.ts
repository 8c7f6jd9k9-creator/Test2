import { NextRequest, NextResponse } from "next/server";
import { apiError, noStore } from "@/server/api";
import { deleteRoom, getRoomStatus } from "@/server/rooms";
import { requireCsrf } from "@/server/http";

export async function GET(request: NextRequest, context: { params: Promise<{ roomId: string }> }) {
  try {
    const { roomId } = await context.params;
    return NextResponse.json(await getRoomStatus(request, roomId), { headers: noStore });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(request: NextRequest, context: { params: Promise<{ roomId: string }> }) {
  const csrfError = requireCsrf(request);
  if (csrfError) return csrfError;
  try {
    const { roomId } = await context.params;
    await deleteRoom(request, roomId);
    return NextResponse.json({ deleted: true }, { headers: noStore });
  } catch (error) {
    return apiError(error);
  }
}
