import { useSignIn } from '@clerk/expo'
import { Href, Link, useRouter } from 'expo-router'
import { styled } from "nativewind"
import React, { useState } from 'react'
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from 'react-native'
import { SafeAreaView as RNSafeAreaView } from 'react-native-safe-area-context'

const SafeAreaView = styled(RNSafeAreaView);

export default function SignIn() {
    const { signIn, errors, fetchStatus } = useSignIn()
    const router = useRouter()

    const [emailAddress, setEmailAddress] = useState('')
    const [password, setPassword] = useState('')

    const onSignInPress = async () => {
        const { error } = await signIn.password({
            identifier: emailAddress,
            password,
        })

        if (error) {
            console.error(JSON.stringify(error, null, 2))
            return
        }

        if (signIn.status === 'complete') {
            await signIn.finalize({
                navigate: ({ decorateUrl }) => {
                    const url = decorateUrl('/')
                    router.replace(url as Href)
                },
            })
        }
    }

    const error = errors.fields.identifier?.message || errors.fields.password?.message || errors.fields.code?.message

    return (
        <SafeAreaView className="auth-safe-area">
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
                className="flex-1"
            >
                <ScrollView contentContainerClassName="auth-content" showsVerticalScrollIndicator={false}>
                    <View className="auth-brand-block">
                        <View className="auth-logo-wrap">
                            <View className="auth-logo-mark">
                                <Text className="auth-logo-mark-text">Q</Text>
                            </View>
                            <View>
                                <Text className="auth-wordmark">Quanteieri</Text>
                                <Text className="auth-wordmark-sub">Smart Billing</Text>
                            </View>
                        </View>

                        <Text className="auth-title">Bentornato</Text>
                        <Text className="auth-subtitle">
                            Accedi per continuare a gestire i tuoi abbonamenti
                        </Text>
                    </View>

                    <View className="auth-card">
                        <View className="auth-form">
                            <View className="auth-field">
                                <Text className="auth-label">Email</Text>
                                <TextInput
                                    autoCapitalize="none"
                                    value={emailAddress}
                                    placeholder="Inserisci la tua email"
                                    placeholderTextColor="rgba(0,0,0,0.4)"
                                    onChangeText={setEmailAddress}
                                    keyboardType="email-address"
                                    className={`auth-input ${errors.fields.identifier ? 'auth-input-error' : ''}`}
                                />
                            </View>

                            <View className="auth-field">
                                <Text className="auth-label">Password</Text>
                                <TextInput
                                    value={password}
                                    placeholder="Inserisci la tua password"
                                    placeholderTextColor="rgba(0,0,0,0.4)"
                                    secureTextEntry={true}
                                    onChangeText={setPassword}
                                    className={`auth-input ${errors.fields.password ? 'auth-input-error' : ''}`}
                                />
                            </View>

                            {error && <Text className="auth-error">{error}</Text>}

                            <TouchableOpacity
                                onPress={onSignInPress}
                                disabled={fetchStatus === 'fetching' || !emailAddress || !password}
                                className={`auth-button ${fetchStatus === 'fetching' || !emailAddress || !password ? 'auth-button-disabled' : ''}`}
                            >
                                {fetchStatus === 'fetching' ? (
                                    <ActivityIndicator color="#081126" />
                                ) : (
                                    <Text className="auth-button-text">Accedi</Text>
                                )}
                            </TouchableOpacity>
                        </View>
                    </View>

                    <View className="auth-link-row">
                        <Text className="auth-link-copy">Nuovo su Quanteieri?</Text>
                        <Link href="/(auth)/sign-up" asChild>
                            <TouchableOpacity>
                                <Text className="auth-link">Crea un account</Text>
                            </TouchableOpacity>
                        </Link>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    )
}
