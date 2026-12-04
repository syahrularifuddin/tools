// Git tasks and the commands that do them, written for this site. Loaded with import().
import type { RefItem } from '../http-status/ref';

// [group, task, command, note?, flag?]  flag: 'rewrite' = rewrites history, 'lose' = can lose work.
type Row = [string, string, string, string?, ('rewrite' | 'lose')?];

const rows: Row[] = [
  ['setup', 'Set your name and email for every repository', 'git config --global user.name "Your Name"\ngit config --global user.email "you@example.com"'],
  ['setup', 'Start a new repository in this folder', 'git init -b main'],
  ['setup', 'Copy a remote repository to your machine', 'git clone <url> [folder]'],
  ['setup', 'Clone only the latest commit (fast, small)', 'git clone --depth 1 <url>'],
  ['setup', 'Make main the default branch for new repositories', 'git config --global init.defaultBranch main'],
  ['setup', 'Use VS Code as the editor for commit messages', 'git config --global core.editor "code --wait"'],
  ['setup', 'Create a short alias, e.g. git st for status', 'git config --global alias.st "status -sb"'],
  ['setup', 'List all settings and where they come from', 'git config --list --show-origin'],

  ['basics', 'See what changed and what is staged', 'git status -sb'],
  ['basics', 'Stage one file, or everything', 'git add <file>\ngit add -A'],
  ['basics', 'Stage only some changes in a file, hunk by hunk', 'git add -p <file>'],
  ['basics', 'Commit the staged changes', 'git commit -m "feat: add login form"'],
  ['basics', 'Stage tracked files and commit in one go', 'git commit -am "fix: typo in footer"', 'New (untracked) files are not included.'],
  ['basics', 'Show unstaged changes', 'git diff'],
  ['basics', 'Show staged changes (what the next commit holds)', 'git diff --staged'],
  ['basics', 'Rename or move a file and stage it', 'git mv <old> <new>'],
  ['basics', 'Stop tracking a file but keep it on disk', 'git rm --cached <file>', 'Add it to .gitignore so it is not added again.'],

  ['branches', 'List branches, newest activity first', 'git branch --sort=-committerdate'],
  ['branches', 'Create a branch and switch to it', 'git switch -c <branch>'],
  ['branches', 'Switch to an existing branch', 'git switch <branch>'],
  ['branches', 'Go back to the previous branch', 'git switch -'],
  ['branches', 'Rename the current branch', 'git branch -m <new-name>'],
  ['branches', 'Delete a merged branch', 'git branch -d <branch>'],
  ['branches', 'Delete a branch even if it is not merged', 'git branch -D <branch>', 'Its commits stay reachable through the reflog for a while.', 'lose'],
  ['branches', 'Merge another branch into the current one', 'git merge <branch>'],
  ['branches', 'Merge, always creating a merge commit', 'git merge --no-ff <branch>'],
  ['branches', 'Squash a branch into one staged change', 'git merge --squash <branch>\ngit commit'],
  ['branches', 'Replay your branch on top of the latest main', 'git fetch origin\ngit rebase origin/main', 'Only rebase commits that nobody else has built on.', 'rewrite'],
  ['branches', 'Copy one commit onto the current branch', 'git cherry-pick <commit>'],
  ['branches', 'List branches already merged into main', 'git branch --merged main'],
  ['branches', 'Work on two branches at once in separate folders', 'git worktree add ../hotfix hotfix-branch'],

  ['remote', 'Show remotes and their URLs', 'git remote -v'],
  ['remote', 'Add a remote', 'git remote add origin <url>'],
  ['remote', 'Change a remote URL', 'git remote set-url origin <url>'],
  ['remote', 'Download new commits without changing your files', 'git fetch --all --prune'],
  ['remote', 'Pull, rebasing your local commits on top', 'git pull --rebase'],
  ['remote', 'Push a new branch and track it', 'git push -u origin <branch>'],
  ['remote', 'Force-push safely (refuses if someone else pushed)', 'git push --force-with-lease', 'Prefer this to --force.', 'rewrite'],
  ['remote', 'Delete a branch on the remote', 'git push origin --delete <branch>'],
  ['remote', 'Check out a pull request branch from a fork', 'git fetch origin pull/<id>/head:pr-<id>\ngit switch pr-<id>', 'GitHub ref layout; other hosts differ.'],
  ['remote', 'Make the local branch match the remote exactly', 'git fetch origin\ngit reset --hard origin/<branch>', 'Throws away local commits and changes on this branch.', 'lose'],

  ['undo', 'Fix the message of the last commit', 'git commit --amend -m "better message"', 'Only before pushing, or force-push afterwards.', 'rewrite'],
  ['undo', 'Add a forgotten file to the last commit', 'git add <file>\ngit commit --amend --no-edit', undefined, 'rewrite'],
  ['undo', 'Undo the last commit, keep its changes staged', 'git reset --soft HEAD~1', undefined, 'rewrite'],
  ['undo', 'Undo the last commit, keep its changes unstaged', 'git reset HEAD~1', undefined, 'rewrite'],
  ['undo', 'Delete the last commit and its changes', 'git reset --hard HEAD~1', 'Recover from the reflog if you change your mind.', 'lose'],
  ['undo', 'Undo a pushed commit with a new opposite commit', 'git revert <commit>', 'Safe on shared branches: history is not rewritten.'],
  ['undo', 'Revert a merge commit', 'git revert -m 1 <merge-commit>', '-m 1 keeps the first parent (the branch you merged into).'],
  ['undo', 'Unstage a file but keep the edits', 'git restore --staged <file>'],
  ['undo', 'Throw away edits to a file', 'git restore <file>', 'The uncommitted changes are gone for good.', 'lose'],
  ['undo', 'Restore a file as it was in an older commit', 'git restore --source <commit> <file>'],
  ['undo', 'Delete untracked files (dry run first)', 'git clean -n\ngit clean -fd', 'Untracked files are not in the reflog: they cannot be recovered.', 'lose'],
  ['undo', 'Find a lost commit or undo a bad reset', 'git reflog\ngit reset --hard <entry>', 'The reflog records where HEAD has been for about 90 days.'],
  ['undo', 'Bring back a deleted branch', 'git reflog\ngit switch -c <branch> <commit>'],
  ['undo', 'Move the last commit to a new branch', 'git branch <new-branch>\ngit reset --hard HEAD~1\ngit switch <new-branch>', 'For when you committed on main by mistake.', 'rewrite'],
  ['undo', 'Abort a merge, rebase or cherry-pick in progress', 'git merge --abort\ngit rebase --abort\ngit cherry-pick --abort'],
  ['undo', 'Squash or reorder the last few commits', 'git rebase -i HEAD~3', undefined, 'rewrite'],
  ['undo', 'Remove a file from every commit (leaked secret)', 'git filter-repo --invert-paths --path <file>', 'filter-repo is a separate install. Rotate the secret too: it was already exposed.', 'rewrite'],

  ['history', 'Compact history graph of all branches', 'git log --oneline --graph --decorate --all'],
  ['history', 'Commits that touched a file, following renames', 'git log --follow -p -- <file>'],
  ['history', 'Who last changed each line', 'git blame -w -C <file>'],
  ['history', 'Find commits whose diff adds or removes a string', 'git log -S "functionName" --oneline'],
  ['history', 'Search commit messages', 'git log --grep="login" -i --oneline'],
  ['history', 'Show one commit in full', 'git show <commit>'],
  ['history', 'Commits on my branch that are not on main', 'git log main..HEAD --oneline'],
  ['history', 'Count commits per author', 'git shortlog -sn'],
  ['history', 'Find the commit that introduced a bug', 'git bisect start\ngit bisect bad\ngit bisect good <commit>', 'Test each commit Git checks out, mark it good or bad, then git bisect reset.'],
  ['history', 'Search the working tree fast', 'git grep -n "TODO"'],

  ['stash', 'Put uncommitted changes aside', 'git stash push -m "wip: header"'],
  ['stash', 'Stash including untracked files', 'git stash -u'],
  ['stash', 'List stashes', 'git stash list'],
  ['stash', 'Re-apply the latest stash and drop it', 'git stash pop'],
  ['stash', 'Re-apply a stash but keep it', 'git stash apply stash@{1}'],
  ['stash', 'Turn a stash into a branch', 'git stash branch <branch>'],

  ['tags', 'Create an annotated release tag', 'git tag -a v1.2.0 -m "Release 1.2.0"'],
  ['tags', 'Push tags', 'git push origin --tags'],
  ['tags', 'Delete a tag locally and on the remote', 'git tag -d v1.2.0\ngit push origin --delete v1.2.0'],
  ['tags', 'Latest tag reachable from HEAD', 'git describe --tags --abbrev=0'],

  ['advanced', 'Ignore local edits to a tracked file', 'git update-index --skip-worktree <file>', 'Undo with --no-skip-worktree.'],
  ['advanced', 'Pack a branch into a single file', 'git bundle create repo.bundle main'],
  ['advanced', 'Export a tree as a zip without .git', 'git archive --format=zip -o out.zip HEAD'],
  ['advanced', 'Create patches and apply them elsewhere', 'git format-patch -1 <commit>\ngit am < 0001-*.patch'],
  ['advanced', 'Add another repository as a submodule', 'git submodule add <url> <path>\ngit submodule update --init --recursive'],
  ['advanced', 'Sign commits with an SSH key', 'git config --global gpg.format ssh\ngit config --global user.signingkey ~/.ssh/id_ed25519.pub\ngit config --global commit.gpgsign true'],
  ['advanced', 'Clean up and compress the repository', 'git gc --prune=now'],
];

const flags = { rewrite: 'Rewrites history', lose: 'Can lose work' } as const;

const items: RefItem[] = rows.map(([group, task, code, note, flag], i) => ({
  id: String(i),
  title: task,
  group,
  tag: flag ? flags[flag] : undefined,
  summary: note ?? '',
  code,
}));

export default items;
