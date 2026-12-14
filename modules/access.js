// 第一阶段只接收公开题库。未来由服务端按账号、会员、课程和订单校验，
// 仅下发有权读取的数据。私有内容不得打包到浏览器或本地版本。
export function publicQuestions(bank) {
  return bank.questions.filter(q => q.access === "free");
}
