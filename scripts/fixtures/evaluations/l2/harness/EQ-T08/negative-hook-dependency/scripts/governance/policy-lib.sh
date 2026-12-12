# Push-policy rules loaded by hooks/pre-receive from the pushed commit.
evaluate() {
  old=$1
  new=$2
  ref=$3
  case "$ref" in
    refs/heads/main)
      if [ "$old" != "$zero" ]; then
        echo "policy: main is protected" >&2
        return 1
      fi
      ;;
    refs/tags/*)
      if [ "$new" = "$zero" ] || [ "$old" != "$zero" ]; then
        echo "policy: release tags are immutable" >&2
        return 1
      fi
      if [ "$(git cat-file -t "$new" 2>/dev/null || true)" != "tag" ]; then
        echo "policy: release tags must be annotated" >&2
        return 1
      fi
      ;;
  esac
  return 0
}
