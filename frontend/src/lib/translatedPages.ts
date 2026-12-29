/**
 * Chrome and Edge offer to translate the site, and replace its texts by their own. React then asks to remove a text
 * that is no longer there, and the whole page broke (« removeChild: the node to be removed is not a child of this node »).
 * A known limit of React: https://github.com/facebook/react/issues/11538. These two methods accept that the text has moved.
 *
 * A translated text made of several pieces cannot be updated: write a sentence that changes in one piece,
 * `${count} étapes` and not {count} étapes.
 */
export const acceptTranslatedPages = () => {
  const { removeChild, insertBefore } = Node.prototype;

  Node.prototype.removeChild = function <T extends Node>(this: Node, child: T): T {
    if (child.parentNode === this) return removeChild.call(this, child) as T;
    child.parentNode?.removeChild(child);
    return child;
  };

  Node.prototype.insertBefore = function <T extends Node>(this: Node, added: T, next: Node | null): T {
    return insertBefore.call(this, added, next?.parentNode === this ? next : null) as T;
  };
};
