import { SignUp } from "@clerk/nextjs";

export default function SignUpPage() {
    return (
        <div className="min-h-screen flex items-center justify-center bg-background">
            <div className="flex flex-col items-center gap-8">
                {/* Logo / Brand */}
                <div className="text-center">
                    <div className="flex items-center justify-center gap-2 mb-2">
                        <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center">
                            <svg viewBox="0 0 24 24" className="w-6 h-6 fill-primary-foreground">
                                <path d="M20 2H4c-1.1 0-2 .9-2 2v18l4-4h14c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-2 12H6v-2h12v2zm0-3H6V9h12v2zm0-3H6V6h12v2z" />
                            </svg>
                        </div>
                        <span className="text-2xl font-bold text-foreground">Tars Chat</span>
                    </div>
                    <p className="text-muted-foreground text-sm">Join and start chatting instantly</p>
                </div>
                <SignUp
                    appearance={{
                        elements: {
                            rootBox: "shadow-2xl",
                            card: "bg-card border border-border shadow-none rounded-2xl",
                            headerTitle: "text-foreground",
                            headerSubtitle: "text-muted-foreground",
                            socialButtonsBlockButton: "bg-secondary border-border text-foreground hover:bg-accent",
                            formFieldInput: "bg-input border-border text-foreground",
                            formButtonPrimary: "bg-primary hover:bg-primary/90",
                            footerActionLink: "text-primary hover:text-primary/80",
                        },
                    }}
                />
            </div>
        </div>
    );
}
