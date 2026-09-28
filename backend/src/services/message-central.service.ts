import axios from 'axios';

const MESSAGE_CENTRAL_BASE_URL = 'https://cpaas.messagecentral.com';



interface SendOtpResponse {
  responseCode: number;
  message: string;
  data?: {
    verificationId?: string;
    mobileNumber?: string;
    responseCode?: string;
    errorMessage?: string | null;
    timeout?: string;
    transactionId?: string;
  };
}

interface ValidateOtpResponse {
  responseCode: number;
  message: string;
  data?: {
    verificationId?: string;
    mobileNumber?: string;
    responseCode?: string;
    errorMessage?: string | null;
    verificationStatus?: string;
    transactionId?: string;
  };
}

export const sendMessageCentralOtp = async (
  mobileNumber: string
): Promise<SendOtpResponse> => {
  const customerId = process.env.MESSAGE_CENTRAL_CUSTOMER_ID;
  const authToken = process.env.MESSAGE_CENTRAL_AUTH_TOKEN;

  if (!customerId || !authToken) {
    throw new Error('Message Central credentials are not configured');
  }

  const response = await axios.post<SendOtpResponse>(
    `${MESSAGE_CENTRAL_BASE_URL}/verification/v3/send`,
    null,
    {
      params: {
        customerId,
        mobileNumber,
        flowType: 'SMS',
        otpLength: 6,
        countryCode: '91',
      },
      headers: {
        authToken,
        Accept: '*/*',
      },
      timeout: 15000,
    }
  );

  return response.data;
};

export const validateMessageCentralOtp = async (
  verificationId: string,
  code: string
): Promise<ValidateOtpResponse> => {
  const authToken = process.env.MESSAGE_CENTRAL_AUTH_TOKEN;

  if (!authToken) {
    throw new Error('Message Central auth token is not configured');
  }

  const response = await axios.post<ValidateOtpResponse>(
    `${MESSAGE_CENTRAL_BASE_URL}/verification/v3/validateOtp/`,
    null,
    {
      params: {
        verificationId,
        code,
        flowType: 'SMS',
      },
      headers: {
        authToken,
        Accept: '*/*',
      },
      timeout: 15000,
    }
  );

  return response.data;
};