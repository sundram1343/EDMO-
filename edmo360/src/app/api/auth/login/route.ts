import { NextResponse } from "next/server";
import { setAuthCookie, signAuthToken, verifyPassword } from "@/lib/auth";
import { connectDB } from "@/lib/db";
import { User } from "@/lib/models/User";
import { loginSchema } from "@/lib/schemas";
import { ensureDemoUsers, seedSampleData } from "@/lib/seed";
import { serializeUser } from "@/lib/serializers";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid login credentials" },
        { status: 400 }
      );
    }

    await connectDB();

    // Ensure demo accounts (and sample data on an empty database) exist automatically.
    const userCount = await User.countDocuments();
    if (userCount === 0) {
      await seedSampleData();
    } else {
      await ensureDemoUsers();
    }

    const email = parsed.data.email.toLowerCase();
    const user = await User.findOne({ email });
    if (!user) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const valid = await verifyPassword(parsed.data.password, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: "Invalid email or password." },
        { status: 401 }
      );
    }

    const token = await signAuthToken({
      sub: String(user._id),
      email: user.email,
      name: user.name,
      role: user.role,
    });

    const response = NextResponse.json({
      user: serializeUser(user),
    });
    setAuthCookie(response, token);
    return response;
  } catch (error) {
    console.error("Login error:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Unable to sign in right now. Verify MongoDB connection.",
      },
      { status: 500 }
    );
  }
}
