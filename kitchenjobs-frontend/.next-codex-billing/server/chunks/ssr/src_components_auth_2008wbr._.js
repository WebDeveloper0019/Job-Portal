module.exports=[77318,a=>{"use strict";var b=a.i(87924),c=a.i(71133),d=a.i(38246);a.s(["default",0,function(){return(0,b.jsx)(d.default,{href:"/",className:"group inline-flex items-center justify-center rounded-2xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-orange-100","aria-label":"KitchenJobs home",children:(0,b.jsx)(c.default,{src:"/images/logo/kitchenjobs.svg",alt:"KitchenJobs.in",width:210,height:58,priority:!0,className:"h-14 w-auto object-contain transition duration-300 group-hover:scale-[1.02]"})})}])},36413,a=>{"use strict";var b=a.i(87924),c=a.i(72131),d=a.i(38246),e=a.i(50944),f=a.i(2989),g=a.i(64364),h=a.i(33279),i=a.i(77318),j=a.i(50022);let k=/^[6-9]\d{9}$/;a.s(["default",0,()=>{let a=(0,e.useRouter)(),[l,m]=(0,c.useState)(""),[n,o]=(0,c.useState)(""),[p,q]=(0,c.useState)(""),[r,s]=(0,c.useState)(!1),{googleError:t,isGoogleLoading:u,startGoogleAuth:v}=(0,j.useGoogleAuth)({role:"candidate"}),w=async b=>{b.preventDefault();let c=l.replace(/\D/g,"").slice(-10);if(!c)return void o("Mobile number is required.");if(!k.test(c))return void o("Enter a valid 10-digit Indian mobile number.");o(""),q(""),s(!0);try{let b=await (0,g.apiFetch)("/auth/password/send-reset-otp",{method:"POST",body:JSON.stringify({phone:c})});await (0,h.readApiJson)(b,"We could not send reset OTP. Please try again."),q("Reset OTP sent. Opening password reset page..."),a.push(`/reset-password?phone=${encodeURIComponent(c)}`)}catch(a){o((0,h.getFriendlyErrorMessage)(a,"We could not send reset OTP. Please try again."))}finally{s(!1)}},x=`
    w-full
    h-12
    rounded-xl
    border
    border-orange-100
    bg-[#FFFCFA]
    px-4
    text-sm
    text-gray-800
    shadow-sm
    outline-none
    transition-all
    duration-300
    ease-in-out
    placeholder:text-gray-400
    hover:border-orange-200
    hover:bg-white
    focus:border-[#F97316]
    focus:bg-white
    focus:ring-8
    focus:ring-orange-50
  `;return(0,b.jsx)("div",{className:"w-full max-w-md heading-font",children:(0,b.jsxs)("div",{className:"w-full rounded-[24px] border border-orange-100 bg-white/95 p-8 backdrop-blur-xl shadow-[0_24px_70px_rgba(249,115,22,0.14)] transition-all duration-500 hover:shadow-[0_30px_80px_rgba(249,115,22,0.18)]",children:[(0,b.jsx)("div",{className:"mb-6 flex justify-center",children:(0,b.jsx)(i.default,{})}),(0,b.jsxs)("div",{className:"mb-7 text-center",children:[(0,b.jsx)("h2",{className:"text-2xl font-bold tracking-tight text-[#1F2937] sm:text-3xl",children:"Forgot password?"}),(0,b.jsx)("p",{className:"mt-2 text-sm text-gray-500",children:"Enter your registered mobile number and we'll send a reset OTP."})]}),(0,b.jsxs)("form",{onSubmit:w,className:"space-y-5",children:[(0,b.jsxs)("div",{children:[(0,b.jsx)("label",{htmlFor:"phone",className:"mb-1.5 block text-sm font-medium text-gray-700",children:"Mobile Number"}),(0,b.jsx)("input",{type:"tel",name:"phone",id:"phone",value:l,onChange:a=>{m(a.target.value),o(""),q("")},placeholder:"Enter your registered mobile number",className:x,inputMode:"numeric",maxLength:10}),n&&(0,b.jsx)("p",{className:"mt-1 text-xs text-red-500",children:n}),p&&(0,b.jsx)("p",{className:"mt-2 rounded-xl bg-green-50 px-4 py-3 text-xs font-medium text-green-700",children:p})]}),(0,b.jsx)("button",{type:"submit",disabled:r,className:"mt-2 h-12 w-full rounded-xl bg-[#F97316] text-sm font-semibold text-white shadow-lg shadow-orange-200 transition-all duration-300 hover:-translate-y-0.5 hover:bg-orange-600 hover:shadow-xl hover:shadow-orange-300 active:scale-[0.98]",children:r?"Sending OTP...":"Send Reset OTP"})]}),(0,b.jsxs)("div",{className:"my-5 flex items-center gap-3",children:[(0,b.jsx)("div",{className:"h-px flex-1 bg-orange-100"}),(0,b.jsx)("span",{className:"text-xs font-medium text-gray-400",children:"OR"}),(0,b.jsx)("div",{className:"h-px flex-1 bg-orange-100"})]}),(0,b.jsxs)("button",{type:"button",onClick:v,disabled:u,className:"flex h-12 w-full items-center justify-center gap-3 rounded-xl border border-orange-100 bg-white text-sm font-semibold text-gray-700 shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-orange-200 hover:bg-[#FFFCFA] hover:shadow-md active:scale-[0.98]",children:[(0,b.jsx)(f.FcGoogle,{size:22}),u?"Connecting...":"Continue with Google"]}),t&&(0,b.jsx)("p",{className:"mt-3 text-center text-xs font-medium text-red-500",children:t}),(0,b.jsxs)("p",{className:"mt-6 text-center text-sm text-gray-600",children:["Remember your password?",(0,b.jsx)(d.default,{href:"/login",className:"ml-1 font-semibold text-[#F97316] transition hover:text-orange-600 hover:underline",children:"Login"})]})]})})}])}];

//# sourceMappingURL=src_components_auth_2008wbr._.js.map