# Modèles Firestore

Rien à créer à la main : l'API crée les collections au premier chargement du site.
Les identifiants de documents sont des numéros (`1`, `2`, `3`…), sauf indication contraire.
Ne modifie pas `meta/counters` à la main et ne supprime pas dans la console un produit déjà commandé (l'API le masque avec `active: false`).

## users/{id}
| Champ | Type | Exemple |
|---|---|---|
| name | texte | "Ali Ben Salah" |
| email | texte (minuscules) | "ali@mail.com" |
| password | texte (chiffré, bcrypt) | "$2a$10$..." |
| phone | texte ou null | "22123456" |
| address | texte ou null | "Bizerte" |
| role | texte | "CLIENT" ou "ADMIN" |
| createdAt | texte (date ISO) | "2026-12-03T15:00:00Z" |

## emails/{email encodé}
Garantit l'unicité des emails.
| Champ | Type |
|---|---|
| userId | nombre |

## categories/{id}
| Champ | Type |
|---|---|
| name | texte ("Portefeuilles", "Puffs") |

## products/{id}
| Champ | Type | Exemple |
|---|---|---|
| name | texte | "Dark Chocolate" |
| description | texte | |
| price | nombre | 49.5 |
| stock | nombre | 10 |
| name_ar, name_en | texte (facultatif) : nom en arabe / anglais | "محفظة" |
| description_ar, description_en | texte (facultatif) | |
| images | liste de textes (6 max, la première est la principale) | ["https://..."] |
| colors | liste de textes | ["Marron", "Noir"] |
| nicotine | liste de textes | ["0mg", "20mg"] |
| specs | texte, une ligne par info | "Batterie: 950 mAh" |
| active | vrai/faux | true |
| categoryId | nombre ou null | 1 |
| ratingSum | nombre | 9 |
| reviewCount | nombre | 2 |
| createdAt | texte (date ISO) | |

## reviews/{id}
| Champ | Type |
|---|---|
| productId | nombre |
| userId | nombre ou null |
| name | texte |
| rating | nombre de 1 à 5 |
| text | texte (500 caractères max) |
| createdAt | texte (date ISO) |

## orders/{id}
| Champ | Type |
|---|---|
| userId | nombre ou null (invité) |
| customerName, phone, address | texte |
| total | nombre |
| payment | "cod", "bank" ou "d17" |
| status | "PENDING", "PAID", "SHIPPED", "DELIVERED" ou "CANCELLED" |
| createdAt | texte (date ISO) |
| items | liste de `{ productId, name, color, nicotine, quantity, price }` |
| productIds | liste de nombres |

## payment_methods/{code}
L'identifiant est le code (`cod`, `bank`, `d17`).
| Champ | Type |
|---|---|
| code, label, info | texte |
| enabled | vrai/faux |

## meta/counters
Un seul document : dernier numéro utilisé par collection.
| Champ | Type |
|---|---|
| users, categories, products, orders, reviews | nombre |
