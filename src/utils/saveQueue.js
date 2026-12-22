// Copyright (c) dendr000. MIT License.
// 편집기 저장을 한 줄로 세운다. 저장이 겹쳐 옛 글이 새 글을 덮는 일을 막고,
// 다른 화면은 waitForSaves() 로 저장이 끝난 뒤에 불러와 옛 글을 보여 주지 않는다.
let tail = Promise.resolve();

export const enqueueSave = (job) => {
  const run = tail.then(job);
  tail = run.catch(() => {});
  return run;
};

// 서버가 응답하지 않아도 화면이 영영 멈추지 않도록 최대 대기 시간을 둔다.
export const waitForSaves = (maxMs = 5000) => {
  let timer;
  const limit = new Promise((resolve) => { timer = setTimeout(resolve, maxMs); });
  return Promise.race([tail, limit]).finally(() => clearTimeout(timer));
};
