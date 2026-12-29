/**
 * Garde-fou DOM pour React lorsque la traduction automatique du navigateur
 * (Google Translate / Chrome iOS) ou un gestionnaire de mots de passe déplace
 * des nœuds texte gérés par React : évite `NotFoundError` sur removeChild / insertBefore.
 */
export const DOM_TRANSLATE_GUARD_SCRIPT = `(function(){
  if (typeof Node !== "function" || !Node.prototype) return;
  var origRemoveChild = Node.prototype.removeChild;
  Node.prototype.removeChild = function(child) {
    if (child && child.parentNode !== this) {
      return child;
    }
    return origRemoveChild.apply(this, arguments);
  };
  var origInsertBefore = Node.prototype.insertBefore;
  Node.prototype.insertBefore = function(newNode, referenceNode) {
    if (referenceNode && referenceNode.parentNode !== this) {
      return this.appendChild(newNode);
    }
    return origInsertBefore.apply(this, arguments);
  };
})();`;
