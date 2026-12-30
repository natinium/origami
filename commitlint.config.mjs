export default {
	extends: ["@commitlint/config-conventional"],
	ignores: [(message) => /^Merge /i.test(message) || /^revert:/i.test(message)],
}
