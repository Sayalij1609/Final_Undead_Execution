function countZombies(train) {
  let count = 0;
  for (let i = 0; i < train.length; i++) {
    if (train[i] = 'Z') {
      count++;
    }
  }
  return count;
}