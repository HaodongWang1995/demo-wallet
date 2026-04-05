import { Log as LogEvent } from "../generated/MyLog/MyLog";
import { LogEntry } from "../generated/schema";

export function handleLog(event: LogEvent): void {
  const id = event.transaction.hash.toHexString() + "-" + event.logIndex.toString();
  const entity = new LogEntry(id);
  entity.sender = event.params.sender;
  entity.message = event.params.message;
  entity.blockNumber = event.block.number;
  entity.blockTimestamp = event.block.timestamp;
  entity.transactionHash = event.transaction.hash;
  entity.save();
}
