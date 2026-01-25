# VHS Demo for oki-task
# Run with: vhs docs/demo.tape

Output docs/demo.gif

Set Shell "bash"
Set FontSize 16
Set Width 800
Set Height 450
Set Theme "Catppuccin Mocha"
Set Padding 20

Sleep 500ms

# Show install command
Type "npx oki-task install --help"
Enter
Sleep 3s

# Clear
Hide
Type "clear"
Enter
Show
Sleep 500ms

# Create a task file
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
Hide
Type "clear"
Enter
Show
Sleep 500ms

# Show the prompt to AI
Type "echo 'Now tell your AI assistant:'"
Enter
Sleep 500ms
Type "echo ''"
Enter
Type "echo '  Load tasks from tasks.md and execute them'"
Enter
Sleep 2s

# Clear  
Hide
Type "clear"
Enter
Show
Sleep 500ms

# Show features
Type "echo 'oki-task provides:'"
Enter
Sleep 300ms
Type "echo ''"
Enter
Type "echo '  - Automatic task grouping'"
Enter
Sleep 400ms
Type "echo '  - Git checkpoints for rollback'"
Enter
Sleep 400ms
Type "echo '  - Context sharing between tasks'"
Enter
Sleep 400ms
Type "echo '  - Persistent clarifications'"
Enter
Sleep 400ms
Type "echo '  - Comprehensive summaries'"
Enter
Sleep 2s
