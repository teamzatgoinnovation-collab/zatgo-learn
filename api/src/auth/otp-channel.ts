/** Delivery channel for one-time codes. Email now; SMS (+91) can implement this later. */
export interface OtpChannel {
  send(destination: string, code: string): Promise<void>;
}
