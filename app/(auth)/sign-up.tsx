import { useSignUp } from '@clerk/expo'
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

export default function SignUp() {
    const { signUp, errors, fetchStatus } = useSignUp()
    const router = useRouter()

    const [emailAddress, setEmailAddress] = useState('')
    const [password, setPassword] = useState('')
    const [code, setCode] = useState('')
    const [pendingVerification, setPendingVerification] = useState(false)

    const onSignUpPress = async () => {
        const { error } = await signUp.password({
            emailAddress,
            password,
        })

        if (error) {
            console.error(JSON.stringify(error, null, 2))
            return
        }

        if (!error) {
            await signUp.verifications.sendEmailCode()
            setPendingVerification(true)
        }
    }

    const onPressVerify = async () => {
        await signUp.verifications.verifyEmailCode({
            code,
        })

        if (signUp.status === 'complete') {
            await signUp.finalize({
                navigate: ({ decorateUrl }) => {
                    const url = decorateUrl('/')
                    router.replace(url as Href)
                },
            })
        }
    }

    const isPendingVerification = pendingVerification

    const handleNewRegistration = () => {
        setEmailAddress('')
        setPassword('')
        setCode('')
        setPendingVerification(false)
    }

    const error = errors.fields.emailAddress?.message || errors.fields.password?.message || errors.fields.code?.message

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

                        <Text className="auth-title">
                            {isPendingVerification ? 'Verifica account' : 'Inizia ora'}
                        </Text>
                        <Text className="auth-subtitle">
                            {isPendingVerification
                                ? 'Inserisci il codice inviato alla tua email'
                                : 'Crea un account per gestire i tuoi abbonamenti'}
                        </Text>
                    </View>

                    <View className="auth-card">
                        <View className="auth-form">
                            {!isPendingVerification ? (
                                <>
                                    <View className="auth-field">
                                        <Text className="auth-label">Email</Text>
                                        <TextInput
                                            autoCapitalize="none"
                                            value={emailAddress}
                                            placeholder="Inserisci la tua email"
                                            placeholderTextColor="rgba(0,0,0,0.4)"
                                            onChangeText={setEmailAddress}
                                            keyboardType="email-address"
                                            className={`auth-input ${errors.fields.emailAddress ? 'auth-input-error' : ''}`}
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
                                        onPress={onSignUpPress}
                                        disabled={fetchStatus === 'fetching' || !emailAddress || !password}
                                        className={`auth-button ${fetchStatus === 'fetching' || !emailAddress || !password ? 'auth-button-disabled' : ''}`}
                                    >
                                        {fetchStatus === 'fetching' ? (
                                            <ActivityIndicator color="#081126" />
                                        ) : (
                                            <Text className="auth-button-text">Registrati</Text>
                                        )}
                                    </TouchableOpacity>
                                </>
                            ) : (
                                <>
                                    <View className="auth-field">
                                        <Text className="auth-label">Codice di verifica</Text>
                                        <TextInput
                                            value={code}
                                            placeholder="Inserisci il codice"
                                            placeholderTextColor="rgba(0,0,0,0.4)"
                                            onChangeText={setCode}
                                            keyboardType="numeric"
                                            className={`auth-input ${errors.fields.code ? 'auth-input-error' : ''}`}
                                        />
                                    </View>

                                    {error && <Text className="auth-error">{error}</Text>}

                                    <TouchableOpacity
                                        onPress={onPressVerify}
                                        disabled={fetchStatus === 'fetching' || !code}
                                        className={`auth-button ${fetchStatus === 'fetching' || !code ? 'auth-button-disabled' : ''}`}
                                    >
                                        {fetchStatus === 'fetching' ? (
                                            <ActivityIndicator color="#081126" />
                                        ) : (
                                            <Text className="auth-button-text">Verifica</Text>
                                        )}
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        className="auth-secondary-button"
                                        onPress={() => signUp.verifications.sendEmailCode()}
                                    >
                                        <Text className="auth-secondary-button-text">Invia un nuovo codice</Text>
                                    </TouchableOpacity>

                                    <TouchableOpacity
                                        className="auth-secondary-button"
                                        onPress={handleNewRegistration}
                                    >
                                        <Text className="auth-secondary-button-text">Nuova registrazione</Text>
                                    </TouchableOpacity>
                                </>
                            )}
                        </View>
                    </View>

                    <View className="auth-link-row">
                        <Text className="auth-link-copy">Hai già un account?</Text>
                        <Link href="/(auth)/sign-in" asChild>
                            <TouchableOpacity>
                                <Text className="auth-link">Accedi</Text>
                            </TouchableOpacity>
                        </Link>
                    </View>
                </ScrollView>
            </KeyboardAvoidingView>
        </SafeAreaView>
    )
}
