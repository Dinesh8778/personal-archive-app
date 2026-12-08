let filesRefreshNeeded = false;

export function markFilesRefreshNeeded() {
  filesRefreshNeeded = true;
}

export function consumeFilesRefreshNeeded() {
  if (!filesRefreshNeeded) return false;
  filesRefreshNeeded = false;
  return true;
}
