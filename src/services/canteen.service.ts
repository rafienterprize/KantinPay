import bcrypt from "bcryptjs";
import { store } from "@/lib/db/store";
import { Canteen } from "@/types";

export const canteenService = {
  getCanteens(search = "", categoryFilter = "", statusFilter = ""): Canteen[] {
    let list = store.getCanteens();

    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(q) ||
          c.ownerName.toLowerCase().includes(q) ||
          (c.description && c.description.toLowerCase().includes(q))
      );
    }

    if (categoryFilter && categoryFilter !== "all") {
      list = list.filter((c) => c.category?.toLowerCase() === categoryFilter.toLowerCase());
    }

    if (statusFilter && statusFilter !== "all") {
      list = list.filter((c) => c.status === statusFilter);
    }

    return list;
  },

  getCanteenById(id: string): Canteen | undefined {
    return store.getCanteenById(id);
  },

  createCanteen(data: {
    name: string;
    ownerName: string;
    whatsappNumber: string;
    email?: string;
    password?: string;
    description?: string;
    category?: string;
  }): { success: boolean; message: string; error?: string; canteen?: Canteen } {
    let merchantUserId: string | undefined;

    if (data.email && data.password) {
      const normalizedEmail = data.email.trim().toLowerCase();
      if (store.getUserByEmail(normalizedEmail)) {
        return {
          success: false,
          message: "Email sudah terdaftar.",
          error: "Email akun kantin tersebut sudah terdaftar. Gunakan email lain.",
        };
      }

      const passwordHash = bcrypt.hashSync(data.password, 10);
      const merchantUser = store.addMerchant({
        fullName: data.ownerName.trim(),
        email: normalizedEmail,
        passwordHash,
        whatsappNumber: data.whatsappNumber.trim(),
        balance: 0,
        status: "active",
      });
      merchantUserId = merchantUser.id;
    }

    const newCanteen = store.addCanteen({
      name: data.name.trim(),
      ownerName: data.ownerName.trim(),
      whatsappNumber: data.whatsappNumber.trim(),
      merchantUserId,
      description: data.description?.trim(),
      category: data.category || "Makanan & Minuman",
      status: "active",
      connectionStatus: "online",
    });

    return {
      success: true,
      message: `Kantin ${newCanteen.name} beserta akun login berhasil didaftarkan!`,
      canteen: newCanteen,
    };
  },
};
