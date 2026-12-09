export const navigation = [
  { id: 'dashboard', label: 'Dashboard', icon: '⌂' },
  { id: 'contacts', label: 'Contacts', icon: '◉' },
  { id: 'campaigns', label: 'Campaigns', icon: '▤' },
  { id: 'test-sms', label: 'Test SMS', icon: '↗' },
  { id: 'wallet', label: 'Wallet', icon: '₦' },
  { id: 'transactions', label: 'Transaction History', icon: '↻' },
]

export const currency = (amount) =>
  new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    maximumFractionDigits: 2,
  }).format(Number(amount) || 0)

export const dateTime = (value) => value ? new Date(value).toLocaleString() : '—'
export const transactionLabel = (transaction) => {
  if (transaction.transaction_source === 'payment') return 'Flutterwave top-up attempt'
  if (transaction.type === 'recharge') return 'Wallet top-up'
  if (transaction.type === 'sms_reserve') return `Campaign SMS reserve${transaction.campaign_name ? ` · ${transaction.campaign_name}` : ''}`
  if (transaction.type === 'sms_charge') return `Campaign SMS charge${transaction.campaign_name ? ` · ${transaction.campaign_name}` : ''}`
  if (transaction.type === 'sms_refund') return `Campaign SMS refund${transaction.campaign_name ? ` · ${transaction.campaign_name}` : ''}`
  return transaction.type
}
export const transactionAmount = (transaction) => {
  if (transaction.transaction_source === 'payment') return currency(transaction.amount)
  const isCredit = ['recharge', 'sms_refund'].includes(transaction.type)
  return `${isCredit ? '+' : '−'}${currency(transaction.amount)}`
}
export const filterContacts = (contacts, query) => {
  const search = query.trim().toLocaleLowerCase()
  if (!search) return contacts
  return contacts.filter((contact) =>
    `${contact.name || ''} ${contact.phone || ''}`.toLocaleLowerCase().includes(search)
  )
}

export const getErrorMessage = (error) =>
  error.response?.data?.message || error.message || 'Something went wrong'
