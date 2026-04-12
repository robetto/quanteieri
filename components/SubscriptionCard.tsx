import { formatCurrency, formatStatusLabel, formatSubscriptionDateTime } from '@/lib/utils'
import clsx from 'clsx'
import { Image } from 'expo-image'
import React from 'react'
import { Pressable, Text, View } from 'react-native'

const SubscriptionCard = ({ name, price, onPress, expanded, status, billing, icon, currency, color, startDate, category, plan, renewalDate, paymentMethod }: SubscriptionCardProps) => {

    return (
        <Pressable onPress={onPress} className={clsx('sub-card', expanded ? 'sub-card-expanded' : 'bg-card')} style={!expanded && color ? { backgroundColor: color } : undefined}>
            <View className='sub-head'>
                <View className='sub-main'>
                    <Image source={icon} className='sub-icon' />
                    <View className='sub-copy'>
                        <Text className='sub-title' numberOfLines={1}>{name}</Text>
                        <Text className='sub-meta' numberOfLines={1} ellipsizeMode='tail'>{category?.trim() || plan?.trim() || (renewalDate ? formatSubscriptionDateTime(renewalDate) : '')}</Text>
                    </View>
                </View>

                <View className='sub-price-box'>
                    <Text className='sub-price'>{formatCurrency(price, currency)}</Text>
                    <Text className='sub-billing'>{billing}</Text>
                </View>
            </View>

            {expanded && (
                <View className='sub-bdy'>
                    <View className='sub-details'>
                        <View className='sub-row'>
                            <View className='sub-row-copy'>
                                <Text className='sub-label'>Prossimo rinnovo</Text>
                                <Text className='sub-value' numberOfLines={1} ellipsizeMode='tail'>{paymentMethod?.trim()}</Text>
                            </View>
                        </View>
                        <View className='sub-row'>
                            <View className='sub-row-copy'>
                                <Text className='sub-label'>Category</Text>
                                <Text className='sub-value' numberOfLines={1} ellipsizeMode='tail'>{category?.trim() || plan?.trim()}</Text>
                            </View>
                        </View>
                        <View className='sub-row'>
                            <View className='sub-row-copy'>
                                <Text className='sub-label'>Started</Text>
                                <Text className='sub-value' numberOfLines={1} ellipsizeMode='tail'>
                                    {startDate ? formatSubscriptionDateTime(startDate) : ''}
                                </Text>
                            </View>
                        </View>
                        <View className='sub-row'>
                            <View className='sub-row-copy'>
                                <Text className='sub-label'>Renewal date</Text>
                                <Text className='sub-value' numberOfLines={1} ellipsizeMode='tail'>{renewalDate ? formatSubscriptionDateTime(renewalDate) : ''}</Text>
                            </View>
                        </View>
                        <View className='sub-row'>
                            <View className='sub-row-copy'>
                                <Text className='sub-label'>Status</Text>
                                <Text className='sub-value' numberOfLines={1} ellipsizeMode='tail'>{status ? formatStatusLabel(status) : ''}</Text>
                            </View>
                        </View>
                    </View>
                </View>
            )}
        </Pressable >
    )
}

export default SubscriptionCard