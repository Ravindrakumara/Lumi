import { client } from "./client";

export interface DataNotice {
  read: boolean;
  /** 0: until the learner deletes the account. */
  keep_days: number;
}

export const myDataApi = {
  notice: (): Promise<DataNotice> => client.get("/my-data/notice").then((r) => r.data),

  noticeRead: (): Promise<void> => client.post("/my-data/notice").then(() => undefined),

  download: async () => {
    const { data } = await client.get("/my-data", { responseType: "blob" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(data);
    link.download = "my-lumi-data.txt";
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  },
};
