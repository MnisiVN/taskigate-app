export const getUserFriendlyError = (error: any, context?: string): { title: string; description: string } => {
  if (!error) {
    return {
      title: "Error",
      description: "An unexpected error occurred"
    };
  }
  
  const message = error?.message || String(error);
  
  // Map common database/API errors to user-friendly messages
  if (message.includes("not found")) {
    return {
      title: "Not Found",
      description: `The requested ${context || "item"} could not be found`
    };
  }
  
  if (message.includes("permission") || message.includes("unauthorized")) {
    return {
      title: "Permission Denied",
      description: "You don't have permission to perform this action"
    };
  }
  
  if (message.includes("network") || message.includes("fetch")) {
    return {
      title: "Network Error",
      description: "Please check your connection and try again"
    };
  }
  
  if (message.includes("timeout")) {
    return {
      title: "Timeout",
      description: "Request timed out. Please try again"
    };
  }
  
  // Return the original message if no mapping found
  return {
    title: "Error",
    description: message
  };
};
