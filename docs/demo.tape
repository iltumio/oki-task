# VHS Demo for oki-task
# Run with: vhs docs/demo.tape

Output docs/demo.gif

Set Shell "zsh"
Set FontSize 14
Set Width 800
Set Height 500
Set Theme "Catppuccin Mocha"
Set Padding 20

# Title
Type "# oki-task - Batch Task Executor for AI Assistants"
Enter
Sleep 1s

# Clear and start
Type "clear"
Enter
Sleep 500ms

# Show install command
Type "# Install oki-task"
Enter
Sleep 500ms
Type "npx oki-task install --help"
Enter
Sleep 2s

# Clear
Type "clear"
Enter
Sleep 500ms

# Create a task file
Type "# Create a task file"
Enter
Sleep 500ms
Type "cat > tasks.md << 'EOF'"
Enter
Type "- [ ] Create user authentication module"
Enter
Type "- [ ] Add password validation"
Enter
Type "- [ ] Implement JWT token generation"
Enter
Type "- [ ] Write unit tests for auth"
Enter
Type "EOF"
Enter
Sleep 1s

# Show the file
Type "cat tasks.md"
Enter
Sleep 2s

# Clear
Type "clear"
Enter
Sleep 500ms

# Show what happens with AI
Type "# Now ask your AI assistant:"
Enter
Sleep 500ms
Type 'echo "Load tasks from tasks.md and execute them"'
Enter
Sleep 1s

# Show features
Type ""
Enter
Type "# oki-task will:"
Enter
Sleep 300ms
Type "echo '  - Parse and group related tasks'"
Enter
Sleep 300ms
Type "echo '  - Create git checkpoints for rollback'"
Enter
Sleep 300ms
Type "echo '  - Share context between related tasks'"
Enter
Sleep 300ms
Type "echo '  - Ask for clarification when needed'"
Enter
Sleep 300ms
Type "echo '  - Provide a summary when done'"
Enter
Sleep 2s

# End
Type ""
Enter
Type "# Learn more: github.com/stefanodecillis/oki-task"
Enter
Sleep 2s
